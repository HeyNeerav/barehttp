# BareHTTP

A minimal HTTP server built from scratch using **TypeScript and Node.js TCP sockets**.

BareHTTP is a learning project focused on understanding how HTTP works beneath the abstractions provided by frameworks. Instead of relying on Node.js HTTP libraries, it implements TCP connection handling, buffering, HTTP request parsing, response encoding, and streaming.

## Features

- **TCP server:** Connection handling using Node.js TCP sockets.
- **Dynamic buffer:** Custom buffer implementation for managing incoming data.
- **HTTP request parsing:** Parses request lines and headers.
- **HTTP response encoding:** Builds and writes HTTP responses.
- **Request body handling:** Supports `Content-Length` and chunked transfer encoding.
- **Streaming responses:** Uses asynchronous generators to stream response bodies.
- **Echo endpoint:** Reads and returns the complete request body.
- **Sheep endpoint:** Demonstrates streaming with incrementally generated responses.
- **Static file serving:** Serves files from a dedicated `public/` directory.
- **Resource management:** Handles file-handle ownership and cleanup.

## Tech Stack

- TypeScript
- Node.js
- TCP sockets
- pnpm

## Getting Started

### Prerequisites

- Node.js
- pnpm

### Installation

Clone the repository:

```bash
git clone https://github.com/HeyNeerav/barehttp.git
cd barehttp
```

Install dependencies:

```bash
pnpm install
```

Start the development server:

```bash
pnpm run dev
```

The server listens on:

```text
http://127.0.0.1:1234
```

## Available Endpoints

### `GET /`

Returns a basic hello-world response.

### `POST /echo`

Reads the request body and returns it in the response.

```bash
curl -X POST http://127.0.0.1:1234/echo \
  --data "Hello from BareHTTP!"
```

### `GET /sheep`

Streams ten numbered lines, yielding one line every second.

```bash
curl -N http://127.0.0.1:1234/sheep
```

### `GET /files/:path`

Serves static files from the `public/` directory.

For example:

```text
public/
└── hello.txt
```

Request it using:

```bash
curl http://127.0.0.1:1234/files/hello.txt
```

The static-file handler restricts resolved file paths to the configured static root.

## Project Structure

```text
src/
├── buffer/
│   └── dynamic-buffer.ts
├── file/
│   └── types.ts
├── handlers/
│   ├── echo.ts
│   ├── index.ts
│   ├── sheep.ts
│   └── static.ts
├── http/
│   ├── http-error.ts
│   ├── parser.ts
│   ├── request.ts
│   ├── response.ts
│   ├── server.ts
│   └── types.ts
├── tcp/
│   ├── connection.ts
│   ├── listener.ts
│   └── types.ts
└── index.ts
```

## Learning Resources

This project is being developed while following [Build Your Own Web Server](https://build-your-own.org/webserver/), with additional experimentation and modifications along the way.

The goal is to understand the fundamentals of networking and HTTP by implementing the underlying mechanisms rather than hiding them behind a framework.

## Limitations

BareHTTP is an educational project, not a production-ready web server.

It does not aim to implement every part of the HTTP specification. Features such as TLS, range requests, caching, compression, and WebSockets are outside its current scope.

---

**Repository:** [github.com/HeyNeerav/barehttp](https://github.com/HeyNeerav/barehttp)