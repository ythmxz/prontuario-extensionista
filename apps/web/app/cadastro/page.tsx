"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { API_URL, req } from "../common";
import Link from "next/link";
import Image from "next/image";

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
  const isLoading = (status === "loading");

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
      toast.warning("As senhas nao conferem.");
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
      toast.warning("Preencha todos os campos obrigatorios.");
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
        toast.error("Nao foi possivel realizar o cadastro.");
        return;
      }
    } catch (erro) {
      console.log(erro);
      setStatus("error");
      toast.error("Nao foi possivel conectar ao servidor.");
    }
  };

  return (
    <main className="container">
      <section className="left-side">
        <header className="top">
          <div className="brand">
            <div className="heart">
              <Image width={48} height={48} src="/img/c.png" alt="Coração" />
            </div>

            <div>
              <span>NJBV</span>
              <h1>Prontuário Extensionista</h1>
              <p>Núcleo Jovem Bom de Vida</p>
            </div>
          </div>

          <div className="logos">
            <Image width={83} height={83} src="/img/uesc.png" alt="UESC" className="logo-uesc" />
            <Image width={77} height={167} src="/img/njbv.png" alt="NJBV" className="logo-njbv" />
          </div>
        </header>

        <div className="welcome">
          <h2>Crie sua conta!</h2>
          <div className="line"></div>
          <p>Faça seu cadastro para acessar o sistema do prontuário extensionista</p>
        </div>

        <footer>
          <div className="insta">
            <Image width={27} height={27} src="/img/instagram.png" alt="Instagram" />
            <span>@njbv.oficial</span>
          </div>
        </footer>
      </section>

      <section className="right-side">
        <div className="register-card">
          <div className="user-icon">
            <Image width={66} height={66} src="/img/user.png" alt="Usuário" />
          </div>

          <h2>Criar conta</h2>

          <form className="register-form" onSubmit={handleSubmit}>
            <input
              type="text"
              name="name"
              placeholder="Nome completo"
              value={formData.name}
              onChange={handleChange}
              required
            />
            <input
              type="email"
              name="email"
              placeholder="E-mail"
              value={formData.email}
              onChange={handleChange}
              required
            />
            <input
              type="text"
              name="cpf"
              placeholder="CPF"
              value={formData.cpf}
              onChange={handleChange}
              required
            />
            <input
              type="tel"
              name="phone"
              placeholder="Telefone"
              value={formData.phone}
              onChange={handleChange}
              required
            />
            <input
              type="password"
              name="password"
              placeholder="Senha"
              value={formData.password}
              onChange={handleChange}
              required
            />
            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirmar senha"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />

            <button type="submit" className="signup-btn" disabled={isLoading}>
              {isLoading ? "Cadastrando..." : "Cadastrar"}
            </button>

            {
            // <div className="divider">
            //   <span></span>
            //   <p>ou</p>
            //   <span></span>
            // </div>

            // <button type="button" className="google-btn">
            //   <Image width={48} height={48} src="/img/google.png" alt="Google" />
            //   Cadastrar com Google
            // </button>
            }

            <p className="login-link">
              Já tem uma conta? <Link href="/login">Entrar</Link>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}
