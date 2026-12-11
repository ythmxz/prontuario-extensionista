
"use client";

import {
  useState,
  useEffect,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  API_URL,
  getWithAuth,
  type Result,
} from "@/app/common";

import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert";

// ==========================================================
// CONFIGURAÇÕES E TIPOS
// ==========================================================

const initialFormState = {
  email: "",
  password: "",
};

type Status = "idle" | "loading" | "success" | "error";

type LoginResponse = {
  token?: unknown;
  message?: unknown;
  error?: unknown;
};

type AuthInfoResponse = {
  email?: string;
  pessoa?: {
    nome?: string;
  } | null;
};

// ==========================================================
// AUTENTICAÇÃO
// ==========================================================

/**
 * Realiza o login e retorna o token JWT.
 */
export async function loginAndGetToken(args: {
  email: string;
  password: string;
}): Promise<Result<string, string>> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });

  const data = (await response
    .json()
    .catch(() => null)) as LoginResponse | null;

  if (!response.ok) {
    const errorMessage =
      typeof data?.message === "string"
        ? data.message
        : typeof data?.error === "string"
          ? data.error
          : "Não foi possível fazer login. Verifique seu e-mail e senha.";

    return {
      ok: false,
      error: errorMessage,
    };
  }

  if (
    !data ||
    typeof data.token !== "string" ||
    !data.token.trim()
  ) {
    return {
      ok: false,
      error: "O servidor não retornou um token de autenticação válido.",
    };
  }

  return {
    ok: true,
    value: data.token,
  };
}

/**
 * Dispara o evento utilizado pelos componentes
 * para atualizar o estado da autenticação.
 */
function notifyAuthUpdated(): void {
  window.dispatchEvent(
    new Event("njbv-auth-updated"),
  );
}

/**
 * Impede redirecionamentos para endereços externos.
 */
function getSafeDestination(
  returnTo: string | null,
): string {
  if (
    returnTo &&
    returnTo.startsWith("/") &&
    !returnTo.startsWith("//")
  ) {
    return returnTo;
  }

  return "/dashboard";
}

// ==========================================================
// PÁGINA DE LOGIN
// ==========================================================

export default function LoginPage() {
  const router = useRouter();

  const [formData, setFormData] = useState(initialFormState);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [returnTo, setReturnTo] = useState<string | null>(null);

  const isLoading = status === "loading";

  // ========================================================
  // VERIFICAR SESSÃO EXISTENTE
  // ========================================================

  useEffect(() => {
    let active = true;

    const params = new URLSearchParams(window.location.search);
    setReturnTo(params.get("returnTo"));

    async function loadData() {
      const token = localStorage.getItem("token");

      // Não consulta a API quando não existe token.
      if (!token) {
        if (active) {
          setUserEmail(null);
        }

        return;
      }

      try {
        const response = await getWithAuth(
          `${API_URL}/auth/info`,
          {
            cache: "no-store",
          },
        );

        if (!active) return;

        if (!response.ok) {
          setUserEmail(null);

          // Remove somente tokens recusados pela API.
          if (response.status === 401) {
            localStorage.removeItem("token");
            notifyAuthUpdated();
          }

          return;
        }

        const data =
          (await response.json()) as AuthInfoResponse;

        if (!active) return;

        setUserEmail(
          data.pessoa?.nome ||
            data.email ||
            null,
        );
      } catch (error) {
        if (active) {
          setUserEmail(null);
          console.error(
            "Erro ao verificar sessão:",
            error,
          );
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, []);

  // ========================================================
  // CAMPOS DO FORMULÁRIO
  // ========================================================

  const handleChange = (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ========================================================
  // CONTINUAR SESSÃO
  // ========================================================

  const handleContinueSession = () => {
    router.replace(
      getSafeDestination(returnTo),
    );
  };

  // ========================================================
  // ENVIAR LOGIN
  // ========================================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setMessage("");

    if (
      !formData.email.trim() ||
      !formData.password
    ) {
      setStatus("error");
      setMessage(
        "Preencha todos os campos obrigatórios.",
      );
      return;
    }

    setStatus("loading");

    try {
      const result = await loginAndGetToken({
        email: formData.email.trim(),
        password: formData.password,
      });

      if (!result.ok) {
        setStatus("error");
        setMessage(result.error);
        return;
      }

      // Salva o JWT na mesma chave utilizada
      // pelo helper fetchWithAuth do common.ts.
      localStorage.setItem(
        "token",
        result.value,
      );

      // Atualiza os componentes que observam
      // as mudanças no estado de autenticação.
      notifyAuthUpdated();

      setUserEmail(formData.email.trim());
      setStatus("success");
      setMessage("Login realizado com sucesso!");

      // Redireciona para a página solicitada
      // ou para o dashboard.
      const destination =
        getSafeDestination(returnTo);

      router.replace(destination);
    } catch (error) {
      console.error(
        "Erro durante o login:",
        error,
      );

      setStatus("error");
      setMessage(
        "Não foi possível conectar ao servidor. Verifique se a API está funcionando.",
      );
    }
  };

  // ========================================================
  // INTERFACE
  // ========================================================

  return (
    <AuthShell
      heading="Bem vindo de volta!"
      subtitle="Faça o login para acessar o sistema do prontuário extensionista"
      cardTitle="Entrar na sua conta"
    >
      <div className="flex flex-col gap-4">
        {returnTo && (
          <Alert variant="info">
            <AlertDescription>
              Por favor faça o login antes de acessar a página.
            </AlertDescription>
          </Alert>
        )}

        {userEmail !== null && (
          <div className="flex flex-col gap-3">
            <Alert
              variant="info"
              className="text-center"
            >
              <AlertDescription>
                Você já está logado como:{" "}
                <strong>{userEmail}</strong>
              </AlertDescription>
            </Alert>

            <Button
              type="button"
              variant="navy"
              className="w-full"
              onClick={handleContinueSession}
            >
              Continuar como {userEmail}
            </Button>

            <div className="my-1 flex items-center gap-3">
              <Separator className="flex-1" />

              <span className="text-xs text-muted-foreground">
                ou
              </span>

              <Separator className="flex-1" />
            </div>
          </div>
        )}

        <form
          className="flex flex-col gap-3"
          onSubmit={handleSubmit}
        >
          <Input
            type="email"
            name="email"
            placeholder="E-mail"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            required
            disabled={isLoading}
          />

          <Input
            type="password"
            name="password"
            placeholder="Senha"
            value={formData.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
            disabled={isLoading}
          />

          <Button
            type="submit"
            variant="navy"
            className="mt-1 w-full"
            disabled={isLoading}
          >
            {isLoading
              ? "Entrando..."
              : "Entrar"}
          </Button>

          {message && (
            <Alert
              variant={
                status === "error"
                  ? "destructive"
                  : "success"
              }
              aria-live="polite"
            >
              <AlertDescription className="text-center">
                {message}
              </AlertDescription>
            </Alert>
          )}
        </form>

        <div className="my-1 flex items-center gap-3">
          <Separator className="flex-1" />

          <span className="text-xs text-muted-foreground">
            ou
          </span>

          <Separator className="flex-1" />
        </div>

        <Button
          asChild
          variant="outline"
          className="w-full"
        >
          <Link href="/cadastro">
            Cadastre-se
          </Link>
        </Button>
      </div>
    </AuthShell>
  );
}
