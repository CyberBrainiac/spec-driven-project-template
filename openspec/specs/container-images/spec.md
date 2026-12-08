# container-images

## Purpose

Each app has a container image for a deploy. The image runs as a user that is not root, has no env file and stops cleanly.

Shared data of the examples:

For the requirements "Back image", "Front image" and "Stop of a container":

- `scripts/docker/smoke.test.mjs` (`node:test`) runs the scenarios. The CI job `docker` builds the images first:
  - `docker build -f apps/back/Dockerfile -t template-back .`
  - `docker build -f apps/front/Dockerfile --build-arg NEXT_PUBLIC_API_URL=http://localhost:3000 -t template-front .`
- The test starts each container with `docker run -d -p <free port>:<app port>`, and removes it after the test.

## Requirements

### Requirement: Back image

The back image SHALL start the back app on port 3000 and SHALL answer `GET /health`. Its process SHALL run as a user that is not root. The image SHALL NOT have a `.env` file of the build context.

#### Scenario: Back image answers the health route

- **WHEN** the test starts `template-back` and sends `GET /health`
- **THEN** the back app returns `200` with `data.status: 'ok'`

#### Scenario: Back image runs as a user that is not root (SEC-05.11)

- **WHEN** the test runs `docker run --rm template-back id -u`
- **THEN** the output is not `0`

#### Scenario: Back image has no env file (SEC-07.9)

- **GIVEN** the CI job made `apps/back/.env` with the text `SECRET_MARKER=1` before the build
- **WHEN** the test runs `docker run --rm template-back sh -c "grep -rl SECRET_MARKER /app || true"`
- **THEN** the output is empty

### Requirement: Front image

The front image SHALL serve the start page on port 3001 with an enforced content security policy. Its process SHALL run as a user that is not root.

#### Scenario: Front image serves the start page (SEC-05.8)

- **WHEN** the test starts `template-front` and sends `GET /`
- **THEN** the front app returns `200`
- **AND** the response has the header `Content-Security-Policy`

#### Scenario: Front image runs as a user that is not root (SEC-05.11)

- **WHEN** the test runs `docker run --rm template-front id -u`
- **THEN** the output is not `0`

### Requirement: Stop of a container

`docker stop` SHALL stop the back container with the graceful shutdown of change `261208-1518`, before Docker kills it.

#### Scenario: Back container stops cleanly

- **GIVEN** `template-back` runs
- **WHEN** the test runs `docker stop --time 10` on the container
- **THEN** the container stops in less than 10 seconds with the exit code 0 or 143, not 137
- **AND** the container log has `Back is stopping (SIGTERM)` and `Back stopped`
