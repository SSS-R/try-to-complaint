-- Everything before this point was unencrypted sample data. It can't be converted (a post's author can only be
-- marked with that author's own secret), so the tables are emptied. `npm run db:seed` adds sample data again.
TRUNCATE "users", "complaints", "status_events", "replies", "me_too", "reports", "audit_log" RESTART IDENTITY;--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'rotate';--> statement-breakpoint
ALTER TABLE "reports" DROP CONSTRAINT "reports_complaint_id_reply_id_reporter_id_unique";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_username_unique";--> statement-breakpoint
ALTER TABLE "complaints" DROP CONSTRAINT "complaints_author_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "me_too" DROP CONSTRAINT "me_too_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "replies" DROP CONSTRAINT "replies_author_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "reports" DROP CONSTRAINT "reports_reporter_id_users_id_fk";
--> statement-breakpoint
DROP INDEX "complaints_author_id_index";--> statement-breakpoint
ALTER TABLE "me_too" DROP CONSTRAINT "me_too_complaint_id_user_id_pk";--> statement-breakpoint
ALTER TABLE "complaints" DROP COLUMN "author_id";--> statement-breakpoint
ALTER TABLE "me_too" DROP COLUMN "user_id";--> statement-breakpoint
ALTER TABLE "replies" DROP COLUMN "author_id";--> statement-breakpoint
ALTER TABLE "reports" DROP COLUMN "reporter_id";