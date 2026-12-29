CREATE TYPE "public"."credit_reason" AS ENUM('signup_grant', 'topup', 'question', 'refund', 'admin');--> statement-breakpoint
CREATE TYPE "public"."crypto_chain" AS ENUM('solana', 'ethereum', 'base');--> statement-breakpoint
CREATE TYPE "public"."crypto_token" AS ENUM('SOL', 'ETH', 'USDC');--> statement-breakpoint
CREATE TYPE "public"."payment_kind" AS ENUM('subscription_invoice', 'topup');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('card', 'crypto');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'succeeded', 'failed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."plan" AS ENUM('basic', 'premium', 'premium_plus');--> statement-breakpoint
CREATE TYPE "public"."question_outcome" AS ENUM('answered', 'no_quorum', 'error');--> statement-breakpoint
CREATE TYPE "public"."question_paid_with" AS ENUM('anon_free', 'plan', 'credits');--> statement-breakpoint
CREATE TYPE "public"."subscription_status" AS ENUM('incomplete', 'incomplete_expired', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused');--> statement-breakpoint
CREATE TABLE "credit_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"delta" integer NOT NULL,
	"reason" "credit_reason" NOT NULL,
	"balance_after" integer NOT NULL,
	"payment_id" uuid,
	"question_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "credit_ledger_delta_not_zero" CHECK ("credit_ledger"."delta" <> 0),
	CONSTRAINT "credit_ledger_balance_not_negative" CHECK ("credit_ledger"."balance_after" >= 0)
);
--> statement-breakpoint
CREATE TABLE "crypto_quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"topups" integer NOT NULL,
	"token" "crypto_token" NOT NULL,
	"chain" "crypto_chain" NOT NULL,
	"amount_usd_cents" integer NOT NULL,
	"amount_base_units" numeric(78, 0) NOT NULL,
	"price_used_usd" numeric(20, 8) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crypto_quotes_topups_positive" CHECK ("crypto_quotes"."topups" > 0)
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "payment_kind" NOT NULL,
	"method" "payment_method" NOT NULL,
	"token" "crypto_token",
	"chain" "crypto_chain",
	"amount_base_units" numeric(78, 0),
	"amount_usd_cents" integer NOT NULL,
	"credits" integer,
	"status" "payment_status" NOT NULL,
	"stripe_invoice_id" text,
	"stripe_session_id" text,
	"tx_hash" text,
	"quote_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_stripe_invoice_id_unique" UNIQUE("stripe_invoice_id"),
	CONSTRAINT "payments_stripe_session_id_unique" UNIQUE("stripe_session_id"),
	CONSTRAINT "payments_crypto_fields" CHECK (("payments"."method" = 'crypto') = ("payments"."tx_hash" IS NOT NULL AND "payments"."chain" IS NOT NULL AND "payments"."token" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"anon_hash" text,
	"question" text NOT NULL,
	"paid_with" "question_paid_with" NOT NULL,
	"subscription_id" uuid,
	"outcome" "question_outcome",
	"cost_usd" numeric(12, 6),
	"refunded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "questions_has_asker" CHECK ("questions"."user_id" IS NOT NULL OR "questions"."anon_hash" IS NOT NULL),
	CONSTRAINT "questions_plan_has_subscription" CHECK (("questions"."paid_with" = 'plan') = ("questions"."subscription_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"stripe_subscription_id" text NOT NULL,
	"plan" "plan" NOT NULL,
	"status" "subscription_status" NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone NOT NULL,
	"questions_allowed" integer NOT NULL,
	"questions_used" integer DEFAULT 0 NOT NULL,
	"cancel_at_period_end" boolean DEFAULT false NOT NULL,
	"pending_plan" "plan",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscriptions_stripe_subscription_id_unique" UNIQUE("stripe_subscription_id"),
	CONSTRAINT "subscriptions_questions_used_in_range" CHECK ("subscriptions"."questions_used" >= 0 AND "subscriptions"."questions_used" <= "subscriptions"."questions_allowed"),
	CONSTRAINT "subscriptions_period_order" CHECK ("subscriptions"."period_end" > "subscriptions"."period_start")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"privy_did" text NOT NULL,
	"email" text,
	"phone" text,
	"solana_address" text,
	"evm_address" text,
	"stripe_customer_id" text,
	"credits" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_privy_did_unique" UNIQUE("privy_did"),
	CONSTRAINT "users_stripe_customer_id_unique" UNIQUE("stripe_customer_id"),
	CONSTRAINT "users_credits_not_negative" CHECK ("users"."credits" >= 0)
);
--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crypto_quotes" ADD CONSTRAINT "crypto_quotes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_quote_id_crypto_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."crypto_quotes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "credit_ledger_user_id_created_at_idx" ON "credit_ledger" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "credit_ledger_one_signup_grant" ON "credit_ledger" USING btree ("user_id") WHERE "credit_ledger"."reason" = 'signup_grant';--> statement-breakpoint
CREATE UNIQUE INDEX "credit_ledger_question_reason_unique" ON "credit_ledger" USING btree ("question_id","reason") WHERE "credit_ledger"."question_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "credit_ledger_payment_unique" ON "credit_ledger" USING btree ("payment_id") WHERE "credit_ledger"."payment_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "crypto_quotes_user_id_idx" ON "crypto_quotes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "payments_user_id_idx" ON "payments" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_chain_tx_hash_unique" ON "payments" USING btree ("chain","tx_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_quote_id_unique" ON "payments" USING btree ("quote_id");--> statement-breakpoint
CREATE INDEX "questions_user_id_created_at_idx" ON "questions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "subscriptions_user_id_idx" ON "subscriptions" USING btree ("user_id");