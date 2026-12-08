"use client";

import { useState, useEffect, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_URL, getWithAuth, Result } from "@/app/common";
import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";

const initialFormState = {
  email: "",
  password: "",
};

type Status = "idle" | "loading" | "success" | "error";

export async function loginAndGetToken(args: {
  email: string;
  password: string;
}): Promise<Result<string, string>> {
  const resp = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });

  const data = await resp.json();
  if (!resp.ok) {
    return { ok: false, error: "Não foi possível fazer login" };
  }

  return { ok: true, value: (data as { token: string }).token };
}

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState(initialFormState);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const isLoading = status === "loading";

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [returnTo, setReturnTo] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramReturnTo = params.get("returnTo");
    const frame = window.requestAnimationFrame(() => {
      setReturnTo(paramReturnTo);
    });

    async function loadData() {
      try {
        const response = await getWithAuth(`${API_URL}/auth/info`);
        if (!response.ok) return;
        const json = await response.json();
        setUserEmail(json.pessoa?.nome || json.email || null);
      } catch (error) {
        console.log(error);
      }
    }

    loadData();
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleContinueSession = () => {
    router.push("/dashboard");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    if (!formData.email.trim() || !formData.password.trim()) {
      setStatus("error");
      setMessage("Preencha todos os campos obrigatórios.");
      return;
    }

    setStatus("loading");

    try {
      const res = await loginAndGetToken({
        email: formData.email.trim(),
        password: formData.password.trim(),
      });

      if (res.ok) {
        localStorage.setItem("token", res.value);
        setStatus("success");
        setMessage("Entrou!");
      } else {
        setStatus("error");
        setMessage(res.error ?? "Não foi possível fazer login");
        return;
      }

      const destination =
        returnTo?.startsWith("/") && !returnTo.startsWith("//")
          ? returnTo
          : "/dashboard";
      router.replace(destination);
    } catch (erro) {
      console.log(erro);
      setStatus("error");
      setMessage("Não foi possível conectar ao servidor.");
    }
  };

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
            <Alert variant="info" className="text-center">
              <AlertDescription>
                Você já está logado como: <strong>{userEmail}</strong>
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
              <span className="text-xs text-muted-foreground">ou</span>
              <Separator className="flex-1" />
            </div>
          </div>
        )}

        <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
          <Input
            type="email"
            name="email"
            placeholder="E-mail"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
          <Input
            type="password"
            name="password"
            placeholder="Senha"
            value={formData.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
          />

          <Button
            type="submit"
            variant="navy"
            className="mt-1 w-full"
            disabled={isLoading}
          >
            {isLoading ? "Entrando..." : "Entrar"}
          </Button>

          {message && (
            <Alert
              variant={status === "error" ? "destructive" : "success"}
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
          <span className="text-xs text-muted-foreground">ou</span>
          <Separator className="flex-1" />
        </div>

        <Button asChild variant="outline" className="w-full">
          <Link href="/cadastro">Cadastre-se</Link>
        </Button>
      </div>
    </AuthShell>
  );
}
