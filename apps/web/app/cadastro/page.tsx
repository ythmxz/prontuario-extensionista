"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { API_URL, req } from "../common";
import { AuthShell } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialFormState = {
  email: "",
  password: "",
  confirmPassword: "",
};

type Status = "idle" | "loading" | "success" | "error";

export default function CadastroPage() {
  const router = useRouter();
  const [formData, setFormData] = useState(initialFormState);
  const [status, setStatus] = useState<Status>("idle");
  const isLoading = status === "loading";

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setStatus("error");
      toast.warning("As senhas não conferem.");
      return;
    }

    if (!formData.email.trim() || !formData.password) {
      setStatus("error");
      toast.warning("Preencha todos os campos obrigatórios.");
      return;
    }

    setStatus("loading");

    try {
      const res = await req(`${API_URL}/auth/info`, "POST")
        .json({
          email: formData.email.trim(),
          password: formData.password,
        })
        .send<object>();

      if (res.ok) {
        setStatus("success");
        toast.success("Conta criada com sucesso! Faça login para continuar.");
        router.push("/login");
        setFormData(initialFormState);
      } else {
        setStatus("error");
        console.log(res.error);
        toast.error(
          res.error.type === "http" && res.error.status === 409
            ? "Este e-mail já está cadastrado."
            : "Não foi possível realizar o cadastro."
        );
        return;
      }
    } catch (erro) {
      console.log(erro);
      setStatus("error");
      toast.error("Não foi possível conectar ao servidor.");
    }
  };

  return (
    <AuthShell
      heading="Crie sua conta!"
      subtitle="Faça seu cadastro para acessar o sistema do prontuário extensionista"
      cardTitle="Criar conta"
    >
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
          autoComplete="new-password"
          required
        />
        <Input
          type="password"
          name="confirmPassword"
          placeholder="Confirmar senha"
          value={formData.confirmPassword}
          onChange={handleChange}
          autoComplete="new-password"
          required
        />

        <Button
          type="submit"
          variant="navy"
          className="mt-1 w-full"
          disabled={isLoading}
        >
          {isLoading ? "Cadastrando..." : "Cadastrar"}
        </Button>

        <p className="mt-3 text-center text-sm text-muted-foreground">
          Já tem uma conta?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Entrar
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
