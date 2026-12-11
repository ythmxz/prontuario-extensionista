
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Determina a URL da API conforme o ambiente.
 */
function getApiUrl(): string {
  // SSR e Route Handlers.
  if (typeof window === "undefined") {
    return (
      process.env.API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:3333"
    );
  }

  // URL pública configurada explicitamente.
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }

  // Caminho público roteado pela Vercel.
  return "/api";
}

export const API_URL = getApiUrl();

// ==========================================================
// AUTENTICAÇÃO E PERFIS
// ==========================================================

export type UserRole = "MONITOR" | "PROFESSOR" | "GERENTE";

export type CurrentUser = {
  id: string;
  email: string;
  tipo: UserRole;
  pessoaId?: number | null;
  pessoa?: {
    id: number;
    nome: string;
  } | null;
};

/**
 * Hierarquia de permissões:
 *
 * MONITOR < PROFESSOR < GERENTE
 */
const ROLE_LEVEL: Record<UserRole, number> = {
  MONITOR: 1,
  PROFESSOR: 2,
  GERENTE: 3,
};

/**
 * Verifica se o perfil possui, no mínimo,
 * o nível de permissão solicitado.
 */
export function hasMinRole(
  role: UserRole | string | undefined | null,
  minRole: UserRole,
): boolean {
  if (
    typeof role !== "string" ||
    !Object.prototype.hasOwnProperty.call(ROLE_LEVEL, role)
  ) {
    return false;
  }

  return (
    ROLE_LEVEL[role as UserRole] >= ROLE_LEVEL[minRole]
  );
}

/**
 * Obtém os dados do usuário autenticado.
 *
 * Os indicadores de perfil representam o perfil exato.
 * Para verificar permissões hierárquicas, utilize hasMinRole().
 */
export function useCurrentUser() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token")
          : null;

      if (!token) {
        if (active) {
          setUser(null);
          setLoading(false);
        }

        return;
      }

      try {
        const response = await fetchWithAuth(
          `${API_URL}/auth/info`,
          {
            cache: "no-store",
          },
        );

        if (!active) return;

        if (!response.ok) {
          setUser(null);

          // Remove apenas tokens recusados por autenticação.
          if (response.status === 401) {
            localStorage.removeItem("token");
          }

          return;
        }

        const data = (await response.json()) as CurrentUser;

        if (
          !data ||
          !data.id ||
          !Object.prototype.hasOwnProperty.call(
            ROLE_LEVEL,
            data.tipo,
          )
        ) {
          setUser(null);
          return;
        }

        setUser(data);
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadUser();

    window.addEventListener("njbv-auth-updated", loadUser);

    return () => {
      active = false;

      window.removeEventListener(
        "njbv-auth-updated",
        loadUser,
      );
    };
  }, []);

  const role = user?.tipo ?? null;

  return {
    user,
    role,
    loading,

    isGerente: role === "GERENTE",
    isProfessor: role === "PROFESSOR",
    isMonitor: role === "MONITOR",

    hasMinRole: (minRole: UserRole) =>
      hasMinRole(role, minRole),
  };
}

/**
 * Verifica se existe uma sessão autenticada válida.
 */
export async function isLoggedIn(): Promise<boolean> {
  if (typeof window === "undefined") {
    return false;
  }

  const token = localStorage.getItem("token");

  if (!token) {
    return false;
  }

  try {
    const response = await fetchWithAuth(
      `${API_URL}/auth/info`,
      {
        cache: "no-store",
      },
    );

    if (response.status === 401) {
      localStorage.removeItem("token");
      window.dispatchEvent(new Event("njbv-auth-updated"));
    }

    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Encerra a sessão do usuário.
 */
export function useLogOut() {
  const router = useRouter();

  return () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");

      window.dispatchEvent(
        new Event("njbv-auth-updated"),
      );
    }

    router.replace("/login");
  };
}

// ==========================================================
// REQUISIÇÕES AUTENTICADAS
// ==========================================================

/**
 * Gera os cabeçalhos HTTP e adiciona automaticamente
 * o token JWT quando existir uma sessão.
 */
export function getAuthHeaders(
  extra?: HeadersInit,
): Headers {
  const headers = new Headers(extra);

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("token")
      : null;

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return headers;
}

/**
 * Executa requisições HTTP com autenticação automática.
 */
export function fetchWithAuth(
  url: string,
  init?: RequestInit,
): Promise<Response> {
  return fetch(url, {
    ...init,
    headers: getAuthHeaders(init?.headers),
  });
}

/**
 * Compatibilidade com chamadas anteriores.
 */
export function getWithAuth(
  url: string,
  init?: RequestInit,
): Promise<Response> {
  return fetchWithAuth(url, init);
}

// ==========================================================
// CLASSES DE REQUISIÇÃO E RESPOSTA
// ==========================================================

export type RequestError =
  | {
      type: "auth";
      message: string;
    }
  | {
      type: "network";
      message: string;
    }
  | {
      type: "http";
      status: number;
      message: string;
    };

export type Result<T, E> =
  | {
      ok: true;
      value: T;
    }
  | {
      ok: false;
      error: E;
    };

export class Resp<T> {
  constructor(private readonly raw: string) {}

  getJson(): Result<T, null> {
    try {
      return {
        ok: true,
        value: JSON.parse(this.raw) as T,
      };
    } catch {
      return {
        ok: false,
        error: null,
      };
    }
  }

  getRaw(): string {
    return this.raw;
  }
}

export class Req {
  private body?: string;
  private readonly headers = new Headers();
  private authError?: RequestError;

  constructor(
    private readonly url: string,
    private readonly method: string = "GET",
  ) {}

  /**
   * Define um corpo JSON para a requisição.
   */
  json(data: unknown): this {
    this.body = JSON.stringify(data);

    this.headers.set(
      "Content-Type",
      "application/json",
    );

    return this;
  }

  /**
   * Adiciona o token JWT à requisição.
   */
  auth(): this {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("token")
        : null;

    if (!token) {
      this.authError = {
        type: "auth",
        message: "Token de autenticação não encontrado.",
      };

      return this;
    }

    this.authError = undefined;

    this.headers.set(
      "Authorization",
      `Bearer ${token}`,
    );

    return this;
  }

  /**
   * Executa a requisição e trata erros de rede e HTTP.
   */
  async send<T>(): Promise<Result<Resp<T>, RequestError>> {
    if (this.authError) {
      return {
        ok: false,
        error: this.authError,
      };
    }

    let response: Response;

    try {
      response = await fetch(this.url, {
        method: this.method,
        headers: this.headers,
        ...(this.body !== undefined
          ? { body: this.body }
          : {}),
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
      if (response.status === 401 && typeof window !== "undefined") {
        localStorage.removeItem("token");

        window.dispatchEvent(
          new Event("njbv-auth-updated"),
        );
      }

      return {
        ok: false,
        error: {
          type: "http",
          status: response.status,
          message:
            raw ||
            `A requisição falhou com status ${response.status}.`,
        },
      };
    }

    return {
      ok: true,
      value: new Resp<T>(raw),
    };
  }
}

/**
 * Cria uma nova requisição.
 */
export function req(
  url: string,
  method = "GET",
): Req {
  return new Req(url, method);
}

// ==========================================================
// TIPO DE AÇÃO EXTENSIONISTA
// ==========================================================

export type Acao = {
  id: number;
  titulo: string;
  descricao: string;

  dataInicio?: string;
  dataFim?: string | null;

  cargaHoraria: number | string;

  modalidade: string;
  publicoAlvo?: string;

  status: string;

  linhaAtuacaoId?: number | null;
  tipoAcaoId?: number;
  localId?: number;
};

// ==========================================================
// FORMATAÇÃO DE DADOS
// ==========================================================

/**
 * Retorna uma versão formatada do status de uma ação.
 */
export function formatarStatus(status: string): string {
  switch (status) {
    case "EM_ANDAMENTO":
      return "Em andamento";

    case "CONCLUIDA":
      return "Concluída";

    case "PLANEJADA":
      return "Planejada";

    case "CANCELADA":
      return "Cancelada";

    default:
      return status;
  }
}

/**
 * Retorna uma versão formatada da modalidade de uma ação.
 */
export function formatarModalidade(mod: string): string {
  switch (mod) {
    case "PRESENCIAL":
      return "Presencial";

    case "REMOTO":
      return "Remoto";

    case "HIBRIDO":
      return "Híbrido";

    default:
      return mod;
  }
}
