import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ExpressHandler = (req: unknown, res: unknown) => void;

let cachedApp: ExpressHandler | null = null;

async function getExpressApp(): Promise<ExpressHandler> {
  if (!cachedApp) {
    const apiModule = (await import("@app/api")) as { createApp: () => ExpressHandler };
    cachedApp = apiModule.createApp();
  }
  return cachedApp;
}

async function handleRequest(request: NextRequest): Promise<globalThis.Response> {
  const app = await getExpressApp();
  const url = new URL(request.url);
  const targetUrl = `${url.pathname}${url.search}`;

  const bodyBytes =
    request.method === "GET" || request.method === "HEAD"
      ? Buffer.alloc(0)
      : Buffer.from(await request.arrayBuffer());

  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  const remoteIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  const reqStream = Readable.from(bodyBytes.length > 0 ? [bodyBytes] : []);
  const mockReq = Object.assign(reqStream, {
    url: targetUrl,
    originalUrl: targetUrl,
    method: request.method,
    headers,
    httpVersion: "1.1",
    httpVersionMajor: 1,
    httpVersionMinor: 1,
    socket: { remoteAddress: remoteIp },
    connection: { remoteAddress: remoteIp },
  });

  return new Promise<globalThis.Response>((resolve, reject) => {
    const resEmitter = new EventEmitter();
    const resHeaders = new Map<string, string | string[]>();
    const chunks: Buffer[] = [];
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;

      const outHeaders = new Headers();
      for (const [key, value] of resHeaders.entries()) {
        if (Array.isArray(value)) {
          for (const item of value) {
            outHeaders.append(key, item);
          }
        } else {
          outHeaders.set(key, value);
        }
      }

      const body =
        request.method === "HEAD" || mockRes.statusCode === 204 || mockRes.statusCode === 304
          ? null
          : Buffer.concat(chunks);

      resolve(
        new globalThis.Response(body, {
          status: mockRes.statusCode,
          statusText: mockRes.statusMessage,
          headers: outHeaders,
        }),
      );
    };

    const mockRes = Object.assign(resEmitter, {
      statusCode: 200,
      statusMessage: "OK",
      headersSent: false,
      locals: {},
      setHeader(name: string, value: number | string | readonly string[]) {
        const key = name.toLowerCase();
        if (Array.isArray(value)) {
          resHeaders.set(key, value.map(String));
        } else {
          resHeaders.set(key, String(value));
        }
        return this;
      },
      getHeader(name: string) {
        return resHeaders.get(name.toLowerCase());
      },
      getHeaders() {
        return Object.fromEntries(resHeaders.entries());
      },
      getHeaderNames() {
        return Array.from(resHeaders.keys());
      },
      hasHeader(name: string) {
        return resHeaders.has(name.toLowerCase());
      },
      removeHeader(name: string) {
        resHeaders.delete(name.toLowerCase());
      },
      writeHead(
        statusCode: number,
        statusMessageOrHeaders?: string | Record<string, number | string | readonly string[]>,
        maybeHeaders?: Record<string, number | string | readonly string[]>,
      ) {
        this.statusCode = statusCode;
        const headerObj =
          typeof statusMessageOrHeaders === "string" ? maybeHeaders : statusMessageOrHeaders;
        if (typeof statusMessageOrHeaders === "string") {
          this.statusMessage = statusMessageOrHeaders;
        }
        if (headerObj) {
          for (const [k, v] of Object.entries(headerObj)) {
            this.setHeader(k, v);
          }
        }
        this.headersSent = true;
        return this;
      },
      write(chunk: Uint8Array | string, encoding?: BufferEncoding) {
        this.headersSent = true;
        if (chunk) {
          chunks.push(
            Buffer.isBuffer(chunk)
              ? chunk
              : typeof chunk === "string"
                ? Buffer.from(chunk, encoding)
                : Buffer.from(chunk),
          );
        }
        return true;
      },
      end(chunk?: Uint8Array | string | (() => void), encoding?: BufferEncoding) {
        this.headersSent = true;
        if (typeof chunk === "function") {
          chunk();
        } else if (chunk) {
          chunks.push(
            Buffer.isBuffer(chunk)
              ? chunk
              : typeof chunk === "string"
                ? Buffer.from(chunk, encoding)
                : Buffer.from(chunk),
          );
        }
        resEmitter.emit("finish");
        finish();
        return this;
      },
    });

    try {
      app(mockReq, mockRes);
    } catch (err) {
      if (!settled) {
        settled = true;
        reject(err);
      }
    }
  });
}

export async function GET(request: NextRequest): Promise<globalThis.Response> {
  return handleRequest(request);
}

export async function POST(request: NextRequest): Promise<globalThis.Response> {
  return handleRequest(request);
}

export async function PUT(request: NextRequest): Promise<globalThis.Response> {
  return handleRequest(request);
}

export async function PATCH(request: NextRequest): Promise<globalThis.Response> {
  return handleRequest(request);
}

export async function DELETE(request: NextRequest): Promise<globalThis.Response> {
  return handleRequest(request);
}

export async function OPTIONS(request: NextRequest): Promise<globalThis.Response> {
  return handleRequest(request);
}

export async function HEAD(request: NextRequest): Promise<globalThis.Response> {
  return handleRequest(request);
}
