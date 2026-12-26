CREATE TYPE "public"."motion_kind" AS ENUM('add', 'remove');--> statement-breakpoint
CREATE TYPE "public"."motion_outcome" AS ENUM('passed', 'declined');--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'vote';--> statement-breakpoint
ALTER TYPE "public"."audit_action" ADD VALUE 'answer';--> statement-breakpoint
CREATE TABLE "motions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "motions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" integer NOT NULL,
	"kind" "motion_kind" NOT NULL,
	"accepted_at" timestamp with time zone,
	"closes_at" timestamp with time zone NOT NULL,
	"outcome" "motion_outcome",
	"mac" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "votes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"motion_id" integer NOT NULL,
	"admin_id" integer NOT NULL,
	"yes" boolean NOT NULL,
	"mac" text DEFAULT '' NOT NULL,
	CONSTRAINT "votes_motion_id_admin_id_unique" UNIQUE("motion_id","admin_id")
);
--> statement-breakpoint
ALTER TABLE "replies" ADD COLUMN "source" "board";--> statement-breakpoint
ALTER TABLE "motions" ADD CONSTRAINT "motions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_motion_id_motions_id_fk" FOREIGN KEY ("motion_id") REFERENCES "public"."motions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "votes" ADD CONSTRAINT "votes_admin_id_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;