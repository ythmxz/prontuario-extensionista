"use client";

import { useRouter } from "next/navigation";

function getApiUrl(): string {
  // No servidor (SSR, Route Handlers), utiliza o binding de serviço injetado pela Vercel
  if (typeof window === "undefined") {
    return (
      process.env.API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:3333"
    );
  }

  // Se houver URL explicitamente definida via variável pública
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }

  // No navegador (Client-side), utiliza o caminho público /api roteado pelo Vercel
  return "/api";
}

export const API_URL = getApiUrl();

export async function isLoggedIn(): Promise<boolean> {
  if (!localStorage.getItem("token")) return false;

  const resp = await req(`${API_URL}/auth/info`).send<{ ok: boolean }>();
  if (!resp.ok) return false;

  return true;
}

export function logOut(): void {
  localStorage.setItem("token", "");
  const router = useRouter();
  router.replace(`/login`);
  // TODO: por que que não tá funcionando? ...
}

export function getWithAuth(url: string): Promise<Response> {
  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };
  // TODO: verificar se o token é realmente válido ou deu 401; nesse último caso, acho que lançar um erro especial ou algo assim.
  return fetch(url, { headers });
}

export type RequestError =
  | { type: "auth"; message: string }
  | { type: "network"; message: string }
  | { type: "http"; status: number; message: string };

export type Result<T, E> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export class Resp<T> {
  constructor(private readonly raw: string) {}

  getJson(): Result<T, null> {
    try {
      return { ok: true, value: JSON.parse(this.raw) as T };
    } catch {
      return { ok: false, error: null };
    }
  }

  getRaw(): string {
    return this.raw;
  }
}

export class Req {
  private body?: string;
  private readonly headers: Record<string, string> = {};
  private authError?: RequestError;

  constructor(
    private readonly url: string,
    private readonly method: string = "GET",
  ) {}

  json(data: unknown): this {
    this.body = JSON.stringify(data);
    this.headers["Content-Type"] = "application/json";
    return this;
  }

  auth(): this {
    const token = localStorage.getItem("token");

    if (!token) {
      // TODO: esse não é o único contexto em que esse erro devia ser solto. Quando a conexão falha por autenticação também deve ocorrer (aqui é só o token local faltando).
      this.authError = {
        type: "auth",
        message: "Token de autenticação não encontrado.",
      };
      return this;
    }

    delete this.authError;
    this.headers.Authorization = `Bearer ${token}`;
    return this;
  }

  async send<T>(): Promise<Result<Resp<T>, RequestError>> {
    if (this.authError) {
      return { ok: false, error: this.authError };
    }

    let response: Response;

    try {
      response = await fetch(this.url, {
        method: this.method,
        headers: this.headers,
        ...(this.body !== undefined ? { body: this.body } : {}),
      });
    } catch {
      return {
        ok: false,
        error: {
          type: "network",
          message: "Falha de rede ao enviar a requisição.",
        },
      };
    }

    const raw = await response.text();

    if (!response.ok) {
      return {
        ok: false,
        error: {
          type: "http",
          status: response.status,
          message: raw || `A requisição falhou com status ${response.status}.`,
        },
      };
    }

    return { ok: true, value: new Resp<T>(raw) };
  }
}

export function req(url: string, method = "GET"): Req {
  return new Req(url, method);
}
