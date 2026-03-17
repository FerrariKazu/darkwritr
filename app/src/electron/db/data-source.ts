import { DataSource } from "typeorm";
import { DB_PATH } from "../lib/paths";
import * as entities from "@main/entity";
import log from "electron-log/main.js";

/**
 * Database path configuration
 * Points to the SQLite database file location
 */
const databasePath = DB_PATH;
console.log("Database path:", databasePath);
log.info("Database path:", databasePath);

/**
 * Application DataSource configuration
 * Configures TypeORM DataSource for SQLite database
 * 
 * Type: better-sqlite3
 * Database: SQLite file path or :memory: for tests
 * Entities: All entity classes to register
 * Synchronize: Auto-create database schema (FIXME: REMOVE BEFORE RELEASE)
 */
console.log("Creating DataSource with config:", {
  type: "better-sqlite3",
  database: process.env["NODE_ENV"] === "test" ? ":memory:" : databasePath,
  entities,
  synchronize: true, // FIXME: REMOVE BEFORE RELEASE
});
log.info("Creating DataSource with config:", {
  type: "better-sqlite3",
  database: process.env["NODE_ENV"] === "test" ? ":memory:" : databasePath,
  entities,
  synchronize: true, // FIXME: REMOVE BEFORE RELEASE
});

export const AppDataSource = new DataSource({
  type: "better-sqlite3",
  database: process.env["NODE_ENV"] === "test" ? ":memory:" : databasePath,
  entities,
  synchronize: true, // FIXME: REMOVE BEFORE RELEASE
});