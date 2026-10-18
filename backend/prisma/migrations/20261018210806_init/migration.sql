-- CreateEnum
CREATE TYPE "BloodType" AS ENUM ('A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('donor', 'requester', 'admin');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('male', 'female');

-- CreateEnum
CREATE TYPE "Urgency" AS ENUM ('critical', 'high', 'normal');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('open', 'fulfilled', 'cancelled', 'expired');

-- CreateEnum
CREATE TYPE "MatchStatus" AS ENUM ('notified', 'accepted', 'declined', 'expired', 'donated');

-- CreateEnum
CREATE TYPE "DistanceSource" AS ENUM ('osrm', 'haversine');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('email', 'push');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('sent', 'failed');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "donors" (
    "user_id" TEXT NOT NULL,
    "blood_type" "BloodType" NOT NULL,
    "gender" "Gender",
    "birth_date" DATE,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "last_donation_date" DATE,
    "fcm_token" TEXT,

    CONSTRAINT "donors_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "blood_requests" (
    "id" TEXT NOT NULL,
    "requester_id" TEXT NOT NULL,
    "patient_blood_type" "BloodType" NOT NULL,
    "units_needed" INTEGER NOT NULL,
    "hospital_name" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "urgency" "Urgency" NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'open',
    "search_radius_km" INTEGER NOT NULL DEFAULT 5,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blood_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "matches" (
    "id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "donor_id" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "distance_km" DOUBLE PRECISION NOT NULL,
    "road_distance_km" DOUBLE PRECISION,
    "road_duration_min" INTEGER,
    "distance_source" "DistanceSource" NOT NULL,
    "score" DOUBLE PRECISION,
    "status" "MatchStatus" NOT NULL DEFAULT 'notified',
    "notified_at" TIMESTAMP(3),
    "responded_at" TIMESTAMP(3),

    CONSTRAINT "matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "match_id" TEXT,
    "channel" "NotificationChannel" NOT NULL,
    "status" "NotificationStatus" NOT NULL,
    "error" TEXT,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "donors_blood_type_is_available_idx" ON "donors"("blood_type", "is_available");

-- CreateIndex
CREATE INDEX "blood_requests_requester_id_idx" ON "blood_requests"("requester_id");

-- CreateIndex
CREATE INDEX "matches_request_id_rank_idx" ON "matches"("request_id", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "matches_request_id_donor_id_key" ON "matches"("request_id", "donor_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id");

-- AddForeignKey
ALTER TABLE "donors" ADD CONSTRAINT "donors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blood_requests" ADD CONSTRAINT "blood_requests_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "blood_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "donors"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
