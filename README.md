# Mini Messaging Platform

A small messaging app that simulates what happens behind the scenes when you hit "send" in an app like WhatsApp.

You pick a sender and a receiver number, write a message and send it. Then you watch it go from _queued_ to _processing_ to _sent_, live on the page, without refreshing. Just like in a real messaging app, you don't have to check back; the status updates itself.

In real life, delivery isn't always smooth. A carrier can time out, a number can be unreachable or invalid, and the message fails. Those cases are hard to see when everything works on your laptop, so this app makes them happen on purpose: the delivery step is simulated, takes 2 to 5 seconds, and roughly 1 in 5 messages fails with a reason. Send a few and you'll see both outcomes.

## Getting it running

All you need is Docker. If you want to run the apps outside Docker while developing, you'll also need Node 22 or newer.

### The quick way: everything in Docker

```bash
make stack
```

This builds and starts the whole thing: Postgres, RabbitMQ, a short migration step, the API, the worker and the frontend. Once it finishes, open http://localhost:3010 and send your first message.

| What               | Where                                                           |
| ------------------ | --------------------------------------------------------------- |
| Dashboard          | http://localhost:3010                                           |
| API                | http://localhost:3011                                           |
| Health check       | http://localhost:3011/health                                    |
| RabbitMQ dashboard | http://localhost:15673 (user `messaging`, password `messaging`) |
| Postgres           | `localhost:5434`                                                |

When you're done, `make stack-down` stops everything and keeps your data. `make reset` wipes the data as well.

Prefer the terminal? You can talk to the API directly:

```bash
curl -X POST localhost:3011/messages \
  -H 'content-type: application/json' \
  -d '{"sender":"081234567890","receiver":"089876543210","message":"Hello"}'

curl 'localhost:3011/messages?receiver=089876543210'
```

The first call gives you back the new message with status `queued`. Wait a few seconds, run the second one, and it'll say `sent` or `failed`.

### For development: apps on your machine

Here only Postgres and RabbitMQ run in Docker, and the three apps run locally with hot reload.

```bash
npm install
cp database/.env.example database/.env
cp api-service/.env.example api-service/.env
cp worker-service/.env.example worker-service/.env
cp frontend/.env.example frontend/.env.local

docker compose up -d --wait postgres rabbitmq
make db-deploy

make api-dev      # terminal 1, http://localhost:3011
make worker-dev   # terminal 2
make fe-dev       # terminal 3, http://localhost:3010
```

If the Docker version is still running, stop it first with `make stack-down`, since both use the same ports.

Two more commands worth knowing: `make check` runs formatting, linting and type checks across the whole repo, and `make help` lists everything else.

## How a message travels

![Architecture](docs/architecture-diagram.png)

1. You hit send. The frontend calls `POST /messages`, and the API checks the input, saves the message in Postgres as `queued` and sends it back to you right away.
2. The API drops a small job onto a RabbitMQ queue called `messages.send`. The job only holds the message's id.
3. The worker picks the job up and marks the message as `processing`. If the same job somehow arrives twice, the second copy notices the message is already taken and does nothing.
4. The worker "delivers" the message: it waits 2 to 5 seconds, then decides whether it went through. About 1 in 5 fail, with a reason like _carrier timeout_, _recipient unreachable_ or _invalid number_.
5. A carrier timeout or an unreachable recipient might work next time, so the worker tries again: it parks the job in `messages.send.retry` for 5 seconds, and RabbitMQ then puts it back on `messages.send`. A message gets 3 tries in total. While it's waiting, it stays `processing` and shows the reason from the last try. An invalid number fails straight away, since trying again won't fix it.
6. If all 3 tries fail, the message is marked `failed`, and its job is moved to a dead-letter queue, `messages.send.dead`, so you can see in RabbitMQ exactly which messages gave up and why. Jobs the worker can't read, or that keep hitting an unexpected error, end up there too. A database outage is different: those tries don't count, so the job keeps waiting 5 seconds at a time until Postgres is back, and then carries on as normal.
7. Every time the status changes, the worker announces it on a RabbitMQ exchange called `message.status`.
8. The API hears that announcement and passes it to every browser that's looking at that receiver, over a WebSocket. That's the moment the badge on your screen changes.

The API itself is small:

- `POST /messages` sends a message. You can add an `Idempotency-Key` header (any unique string, up to 255 characters) to make retries safe: send the same request again with the same key and you get the first message back, with status `200` and an `Idempotent-Replayed: true` header, instead of a second message. Reusing a key for a different message is rejected with `422`.
- `GET /messages?receiver=<number>` lists the messages sent to a number, newest first. You can add `&limit=` up to 200; the default is 50.
- `GET /health` tells you whether the API can reach Postgres and RabbitMQ.

## The data

Messages live in one Postgres table, `messages`:

| Column           | Type                                                                                                  | What it holds                                                                           |
| ---------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `id`             | UUID                                                                                                  | The message id, also what goes on the queue                                             |
| `sender`         | text, up to 15 chars                                                                                  | The number it's sent from                                                               |
| `receiver`       | text, up to 15 chars                                                                                  | The number it's sent to                                                                 |
| `message`        | text                                                                                                  | The message itself                                                                      |
| `status`         | `queued`, `processing`, `sent`, `failed`                                                              | Where the message is right now, starts as `queued`                                      |
| `failure_reason` | `carrier_timeout`, `recipient_unreachable`, `invalid_number`, `queue_unavailable`, `processing_error` | Why it failed; while a message is waiting for another try, the reason from the last try |
| `created_at`     | timestamp                                                                                             | When you sent it                                                                        |
| `updated_at`     | timestamp                                                                                             | When the status last changed                                                            |

A message only moves forward: `queued → processing → sent` or `failed`. The first three failure reasons come from the simulated delivery; `queue_unavailable` means RabbitMQ was down when you hit send, and `processing_error` means the worker kept running into an unexpected error until it ran out of tries.

A second, small table, `idempotency_keys`, remembers the keys from the `Idempotency-Key` header: the key, a fingerprint (SHA-256) of the request it came with, and the message it created. Keys are deleted after 24 hours, which you can change with `IDEMPOTENCY_KEY_TTL_HOURS`.

## The pieces

- **`api-service`** (NestJS) is the front door. It handles the HTTP API, validates input, saves messages, puts jobs on the queue, and runs the WebSocket server that pushes status updates to browsers.
- **`worker-service`** (NestJS) does the "delivery" in the background: it takes jobs off the queue, simulates sending, updates the database and announces each status change. It has no web server of its own.
- **`frontend`** (Next.js) is the dashboard you see.
- **`shared`** holds the rules everyone has to agree on, like what a valid phone number looks like, the names of the queues and events, and the exact shape of each message passed between services.
- **`database`** holds the Prisma schema, the migrations and the database client that both backend services use.

## Why I built it this way

**NestJS for both backend services.** It's an opinionated framework built with larger, long-lived projects in mind, so the structure (modules, controllers, services, dependency injection) is already decided and looks the same in the API and the worker. Its lifecycle hooks also made shutting down gracefully simple: the worker stops taking new jobs and finishes the ones it's already working on before it exits.

**WebSocket for live updates.** Server-Sent Events would have been enough for today, since the server only pushes status changes to the browser. I went with WebSocket (Socket.IO) because it works in both directions. That leaves room for the browser to send things back to the API later, like a "typing…" indicator in WhatsApp, without switching technology.

**Prisma as the ORM.** I picked Prisma over TypeORM because it's simpler and stricter. The whole schema sits in one file, and the queries are fully typed, so a wrong column name or type shows up as an error in the editor before the code runs, not as a bug at runtime.

**Next.js with axios on the frontend.** Next.js gives a ready-made React setup without having to wire up routing and builds myself. Axios keeps the API calls short: one client with the base URL and a timeout, and errors come back in a shape that's easy to turn into a readable message.

**Tailwind and shadcn/ui for the interface.** shadcn/ui gives me working, accessible pieces (the pop-up, the searchable dropdown, the table, the badges) as plain code inside the project, styled with Tailwind. They're easy to adjust, and I didn't have to build things like keyboard handling in a dropdown from scratch. The layout: your receivers on the left, the selected receiver's messages on the right, and new messages written in a pop-up.

**The receiver list is kept in the browser, using local storage.** Every number you send to or open gets saved there, and the same list feeds both the receivers on the left and the suggestions in the receiver dropdown. No extra API endpoint needed. The catch: another browser starts with an empty list.

**The queue only carries the message id, not the message.** The worker always looks up the latest version in the database, so it never works from an outdated copy. It also makes the "already taken" check from step 3 easy: a single database update that only succeeds if the message is still waiting. Jobs survive a RabbitMQ restart, and the worker handles at most 5 at a time.

**No message is sent twice by accident.** Each send carries a unique key. If a send times out and you press send again, the same key goes with it, and the API returns the first message instead of making a new one. If two copies arrive at the same moment, the database only lets one through. On top of that, the worker never delivers the same message twice. The keys live in Postgres, saved together with the message.

**Running more than one API works.** If you start several copies of the API, each one hears every status update, so your browser gets its update no matter which copy it's connected to. I've only tested it with one copy, though.

**Browsers only get updates for the number they're looking at.** When you open a receiver, the page subscribes to that number and ignores the rest. If an update arrives late and out of order (say, an old "processing" after "sent"), the page keeps the newer status. If the connection drops and comes back, the page reloads the list so nothing missed in between gets lost.

**One repo, with the shared rules in their own packages.** If I change the phone number rule or the shape of an event, every service that depends on it stops compiling until it's updated, so mismatches show up before anything runs. `shared` and `database` aren't separate services; they're bundled into each service when it's built.

## Assumptions I made

- Phone numbers use the local format: digits only, starting with 0, between 8 and 15 characters, like `081234567890`. The form, the API and the WebSocket server all use the same rule.
- Messages are grouped by **receiver**, because the brief asks for `GET /messages?receiver=`. Opening a number shows everything sent to it, from any sender. It's not a two-way chat: there are no conversations or replies, since this system only sends.
- The list of receivers on the left is saved in your browser, not on the server, so a different browser starts with an empty list.
- There's no login. Anyone who can reach the API can see any number's messages.

## What I left out, and the trade-offs

- **Retries are simple.** Every retry waits the same 5 seconds; there's no growing delay between tries. Nothing reads the dead-letter queue yet either, so replaying a message from it is a manual job in the RabbitMQ dashboard.
- **No outbox.** The API saves the message and then puts the job on the queue in the same request. If RabbitMQ happens to be down at that moment, the message is marked `failed` with the reason `queue_unavailable` and you get a 503. So nothing disappears silently, but the message also won't be sent once RabbitMQ is back. An outbox table would solve that.
- **No automated tests yet.** I tested by hand: the curl calls above, the dashboard, and stopping and restarting services to see what happens. The delivery simulator is written so its randomness can be swapped out in tests, but the tests themselves aren't there.
- No paging through old messages; a list shows up to 200.
- Duplicate-send protection only works when the client sends an `Idempotency-Key`. Requests without one are treated as new every time, and keys are forgotten after 24 hours.
- The API and the worker share one database. That's fine at this size; in a bigger system I'd keep them apart.

## What I'd do next

1. **An outbox.** The message and its job get saved together in the database, and a small background process puts jobs on the queue. If RabbitMQ is down, messages wait and go out once it's back, instead of failing straight away.
