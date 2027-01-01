-- Runs once on first container start (docker-entrypoint-initdb.d).
-- Database-per-service: no service may touch another service's database.
CREATE DATABASE users_db;
CREATE DATABASE expenses_db;
CREATE DATABASE reports_db;
CREATE DATABASE quests_db;
CREATE DATABASE notifications_db;
-- Added with sharing-service. This script only runs on a fresh volume; on an existing
-- one, create it once by hand: docker compose exec postgres createdb -U finance sharing_db
CREATE DATABASE sharing_db;
