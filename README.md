# Prodify Newspaper

**An Innovative, Role-Based Weekly Newspaper for Software Teams**

> **Project status:** Initial concept and planning. No application features have been implemented yet.

## Problem Statement

Software organizations generate large amounts of information across Azure DevOps, GitHub, and GitHub Copilot. Work-item progress, sprint health, pull requests, engineering activity, AI usage, and costs are often spread across different reports and datasets.

Different stakeholders need different answers from this information. A CXO wants an organization-wide overview, while a Scrum Master or Agile Team needs a focused view of its own work. Manually collecting, comparing, and interpreting these records is time-consuming, and raw dashboards can be difficult to understand.

**Our challenge is to turn scattered project data into a clear, trustworthy, role-specific weekly newspaper that helps each reader understand what happened, what needs attention, and what is coming next.**

## Proposed Solution

Prodify Newspaper will be a web application that transforms available project data into a personalized newspaper for five roles:


| Role                | Newspaper focus                                                |
| ------------------- | -------------------------------------------------------------- |
| **CXO**             | Overall delivery, commitments, backlog, and AI spending        |
| **Product Manager** | Features, roadmap targets, dependencies, and releases          |
| **DevOps**          | Pull requests, code activity, delivery flow, and Copilot usage |
| **Scrum Master**    | Selected team's sprint progress, capacity, and process health  |
| **Agile Team**      | Assigned team's work, progress, and engineering activity       |

Each newspaper will be organized into three time-based editions:

- **Past Week:** What was completed or changed?
- **Current Week:** What is happening, and what needs attention?
- **Next Week:** What work has recorded upcoming targets or plans?

## Drone View: How We Plan to Build It

1. **Collect data:** Start with the provided Excel and JSON extracts representing Azure DevOps, GitHub, and GitHub Copilot information.
2. **Prepare data:** Clean, validate, and organize the records, while preserving their original source references.
3. **Store data:** Load the structured information into a SQLite reporting database.
4. **Prepare role-specific information:** Use SQL queries and Python logic to select relevant records, calculate metrics, and identify useful insights.
5. **Serve the newspaper:** Build a FastAPI backend to authenticate readers, enforce role and team access, and provide newspaper data through APIs.
6. **Display the newspaper:** Build a React frontend with a readable, newspaper-inspired layout, weekly editions, charts, and supporting details.

### Proposed Technology Stack


| Layer            | Planned technology             |
| ---------------- | ------------------------------ |
| Frontend         | React+Vite                     |
| Backend          | Python, FastAPI                |
| Database         | SQLite                         |
| Data preparation | Python, pandas, openpyxl, JSON |

## Guiding Principles

- **Role relevance:** Show readers information useful to their responsibilities.
- **Team privacy:** Enforce access rules in the backend, not only in the interface.
- **Evidence-based reporting:** Calculate figures from available source records rather than inventing values.
- **Traceability:** Make it possible to inspect where a reported metric came from.
- **Honest data coverage:** Clearly distinguish missing data, incomplete data, snapshots, and future plans.
- **Readable presentation:** Explain what metrics mean in plain language instead of displaying numbers without context.

## Expected Outcome

A user will eventually be able to sign in, open a newspaper tailored to their role, read **Past / Current / Next** weekly editions, understand important changes and risks, and inspect the data behind reported figures.

## Project Roadmap

- [ ]  Review the problem statement and source datasets
- [ ]  Design the database and data-cleaning pipeline
- [ ]  Define metrics and access rules for each role
- [ ]  Build backend APIs and authentication
- [ ]  Build the newspaper-style frontend
- [ ]  Validate calculations, data coverage, and team privacy
- [ ]  Test and demonstrate the complete application

---

*This README describes the project vision for the first commit. Features, architecture details, and implementation instructions will be documented as development progresses.*

## Current ETL setup and execution

Use `Gladiator_Prodify_Newspaper` as the workspace root. The Python virtual environment belongs at the root (`.venv/`), while the ETL code, requirements, data, and SQLite database are in `prodify-etl/`. Use Python 3.11 or newer.

From the workspace root, create the environment and install the ETL dependencies (replace `python3.12` with your installed Python 3.11+ command if needed):

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r prodify-etl/requirements.txt
```

Run the ETL, validate its database, and run the tests from the ETL directory:

```sh
cd prodify-etl
python -m etl --data data --db prodify.db --as-of 2026-12-24
python validate.py --data data --db prodify.db
python -m pytest -q
```

## Database schema diagram

The [database schema SVG](database-schema.svg) shows the tables and foreign-key links defined in `prodify-etl/schema.sql`. It includes every column, with PK (primary key), FK (foreign key), UQ (single-column unique), and NN (not null) markers.

From the workspace root, regenerate the SVG after editing the schema (requires Graphviz `dot`):

```sh
python3 generate_schema_svg.py
```
