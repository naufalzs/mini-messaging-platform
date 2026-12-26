-- CreateEnum
CREATE TYPE "MessageStatus" AS ENUM ('queued', 'processing', 'sent', 'failed');

-- CreateEnum
CREATE TYPE "FailureReason" AS ENUM ('carrier_timeout', 'recipient_unreachable', 'invalid_number', 'queue_unavailable');

-- CreateTable
CREATE TABLE "messages" (
    "id" UUID NOT NULL,
    "sender" VARCHAR(15) NOT NULL,
    "receiver" VARCHAR(15) NOT NULL,
    "message" TEXT NOT NULL,
    "status" "MessageStatus" NOT NULL DEFAULT 'queued',
    "failure_reason" "FailureReason",
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "messages"
    ADD CONSTRAINT "messages_sender_format" CHECK ("sender" ~ '^0[0-9]{7,14}$'),
    ADD CONSTRAINT "messages_receiver_format" CHECK ("receiver" ~ '^0[0-9]{7,14}$'),
    ADD CONSTRAINT "messages_message_length" CHECK (char_length("message") BETWEEN 1 AND 4096);