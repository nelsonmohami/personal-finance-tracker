CREATE TABLE "user_engagement_preferences" (
	"user_id" text PRIMARY KEY NOT NULL,
	"onboarding_status" text DEFAULT 'pending' NOT NULL,
	"remind_bills_due_soon" boolean DEFAULT true NOT NULL,
	"remind_add_to_pot" boolean DEFAULT true NOT NULL,
	"remind_uncategorized_transactions" boolean DEFAULT true NOT NULL,
	"notify_budget_overspending" boolean DEFAULT true NOT NULL,
	"notify_uncategorized_transactions" boolean DEFAULT true NOT NULL,
	"notify_weekly_spending_report" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_engagement_onboarding_status_check" CHECK ("user_engagement_preferences"."onboarding_status" IN ('pending', 'completed', 'skipped'))
);
--> statement-breakpoint
ALTER TABLE "user_engagement_preferences" ADD CONSTRAINT "user_engagement_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;