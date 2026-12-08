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
  name: "",
  email: "",
  cpf: "",
  phone: "",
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

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.cpf.trim() ||
      !formData.phone.trim() ||
      !formData.password
    ) {
      setStatus("error");
      toast.warning("Preencha todos os campos obrigatórios.");
      return;
    }

    setStatus("loading");

    try {
      const res = await req(`${API_URL}/auth/info`, "POST")
        .json({
          name: formData.name.trim(),
          email: formData.email.trim(),
          cpf: formData.cpf.trim(),
          phone: formData.phone.trim(),
          password: formData.password,
        })
        .send<object>();

      if (res.ok) {
        setStatus("success");
        toast.success("Conta criada com sucesso!");
        router.push("/dashboard");
        setFormData(initialFormState);
      } else {
        setStatus("error");
        console.log(res.error);
        toast.error("Não foi possível realizar o cadastro.");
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
          type="text"
          name="name"
          placeholder="Nome completo"
          value={formData.name}
          onChange={handleChange}
          required
        />
        <Input
          type="email"
          name="email"
          placeholder="E-mail"
          value={formData.email}
          onChange={handleChange}
          required
        />
        <Input
          type="text"
          name="cpf"
          inputMode="numeric"
          placeholder="CPF"
          value={formData.cpf}
          onChange={handleChange}
          required
        />
        <Input
          type="tel"
          name="phone"
          placeholder="Telefone"
          value={formData.phone}
          onChange={handleChange}
          required
        />
        <Input
          type="password"
          name="password"
          placeholder="Senha"
          value={formData.password}
          onChange={handleChange}
          required
        />
        <Input
          type="password"
          name="confirmPassword"
          placeholder="Confirmar senha"
          value={formData.confirmPassword}
          onChange={handleChange}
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
