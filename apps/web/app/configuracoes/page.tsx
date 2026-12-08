"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  User,
  UserCheck,
  Bell,
  Shield,
  Moon,
  Save,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import { API_URL, getWithAuth, req } from "@/app/common";
import { AppShell, PageHeader } from "@/components/AppShell";
import { useAppearance } from "@/components/AppearanceProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";

type NotificationPrefs = {
  systemUpdates: boolean;
  appointmentAlerts: boolean;
  adminEmails: boolean;
};

type LinkedPessoa = {
  id: number;
  cursoId?: number | null;
  departamentoId?: number | null;
  cpf: string;
  nome: string;
  dataNascimento: string;
  sexo: string;
  telefone?: string | null;
  email?: string | null;
  endereco?: string | null;
  municipio?: string | null;
  uf?: string | null;
  matricula?: string | null;
  periodoAtual?: number | null;
  dataIngresso?: string | null;
  vinculo?: string | null;
};

type AuthInfoResponse = {
  id: string;
  email: string;
  tipo: string;
  pessoaId?: number | null;
  pessoa?: LinkedPessoa | null;
};

type DepartamentoOpcao = {
  id: number;
  nome: string;
  sigla: string;
};

type CursoOpcao = {
  id: number;
  nome: string;
  sigla?: string | null;
};

type PessoaFormState = {
  nome: string;
  cpf: string;
  dataNascimento: string;
  sexo: string;
  telefone: string;
  email: string;
  endereco: string;
  municipio: string;
  uf: string;
  departamentoId: string;
  cursoId: string;
  matricula: string;
  periodoAtual: string;
  dataIngresso: string;
  vinculo: string;
};

const EMPTY_PESSOA_FORM: PessoaFormState = {
  nome: "",
  cpf: "",
  dataNascimento: "",
  sexo: "",
  telefone: "",
  email: "",
  endereco: "",
  municipio: "",
  uf: "",
  departamentoId: "",
  cursoId: "",
  matricula: "",
  periodoAtual: "",
  dataIngresso: "",
  vinculo: "",
};

const NOTIF_STORAGE_KEY = "njbv-notifications";

const DEFAULT_NOTIFS: NotificationPrefs = {
  systemUpdates: true,
  appointmentAlerts: true,
  adminEmails: false,
};

function toDateInput(value?: string | null): string {
  if (!value) return "";
  return value.slice(0, 10);
}

function pessoaToForm(pessoa: LinkedPessoa): PessoaFormState {
  return {
    nome: pessoa.nome ?? "",
    cpf: pessoa.cpf ?? "",
    dataNascimento: toDateInput(pessoa.dataNascimento),
    sexo: pessoa.sexo ?? "",
    telefone: pessoa.telefone ?? "",
    email: pessoa.email ?? "",
    endereco: pessoa.endereco ?? "",
    municipio: pessoa.municipio ?? "",
    uf: pessoa.uf ?? "",
    departamentoId: pessoa.departamentoId ? String(pessoa.departamentoId) : "",
    cursoId: pessoa.cursoId ? String(pessoa.cursoId) : "",
    matricula: pessoa.matricula ?? "",
    periodoAtual:
      pessoa.periodoAtual !== null && pessoa.periodoAtual !== undefined
        ? String(pessoa.periodoAtual)
        : "",
    dataIngresso: toDateInput(pessoa.dataIngresso),
    vinculo: pessoa.vinculo ?? "",
  };
}

function extrairMensagemErro(raw: string, fallback: string): string {
  try {
    const parsed = JSON.parse(raw) as { message?: string };
    if (parsed?.message) return parsed.message;
  } catch {
    // usa fallback
  }
  return fallback;
}

export default function Configuracoes() {
  const {
    settings,
    setDarkMode,
    setAnimations,
    setCompactLayout,
    resetAppearance,
  } = useAppearance();

  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [pessoaVinculadaId, setPessoaVinculadaId] = useState<number | null>(
    null
  );
  const [pessoaForm, setPessoaForm] =
    useState<PessoaFormState>(EMPTY_PESSOA_FORM);
  const [loadingPessoa, setLoadingPessoa] = useState(true);
  const [savingPessoa, setSavingPessoa] = useState(false);

  const [departamentos, setDepartamentos] = useState<DepartamentoOpcao[]>([]);
  const [cursos, setCursos] = useState<CursoOpcao[]>([]);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [notifs, setNotifs] = useState<NotificationPrefs>(DEFAULT_NOTIFS);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(NOTIF_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
        window.requestAnimationFrame(() => {
          setNotifs({
            systemUpdates: parsed.systemUpdates ?? DEFAULT_NOTIFS.systemUpdates,
            appointmentAlerts:
              parsed.appointmentAlerts ?? DEFAULT_NOTIFS.appointmentAlerts,
            adminEmails: parsed.adminEmails ?? DEFAULT_NOTIFS.adminEmails,
          });
        });
      }
    } catch {
      // ignora erro de leitura
    }

    async function loadInitialData() {
      try {
        const [userResponse, depsResponse, cursosResponse] = await Promise.all([
          getWithAuth(`${API_URL}/auth/info`),
          fetch(`${API_URL}/departments`, { cache: "no-store" }),
          fetch(`${API_URL}/cursos`, { cache: "no-store" }),
        ]);

        if (userResponse.ok) {
          const data = (await userResponse.json()) as AuthInfoResponse;
          setEmail(data.email ?? "");
          setRole(data.tipo ?? "");

          if (data.pessoa) {
            setPessoaVinculadaId(data.pessoa.id);
            setPessoaForm(pessoaToForm(data.pessoa));
          } else {
            setPessoaVinculadaId(null);
            setPessoaForm({
              ...EMPTY_PESSOA_FORM,
              email: data.email ?? "",
            });
          }
        }

        if (depsResponse.ok) {
          const depsData = await depsResponse.json();
          setDepartamentos(Array.isArray(depsData) ? depsData : []);
        }

        if (cursosResponse.ok) {
          const cursosData = await cursosResponse.json();
          setCursos(Array.isArray(cursosData) ? cursosData : []);
        }
      } catch (error) {
        console.log(error);
      } finally {
        setLoadingPessoa(false);
      }
    }

    loadInitialData();
  }, []);

  function updateNotif(key: keyof NotificationPrefs, value: boolean) {
    setNotifs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        window.localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignora erro de escrita
      }
      return next;
    });
  }

  function updatePessoaField<K extends keyof PessoaFormState>(
    key: K,
    value: PessoaFormState[K]
  ) {
    setPessoaForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim()) {
      toast.warning("Informe o e-mail.");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await req(`${API_URL}/auth/info`, "PATCH")
        .auth()
        .json({
          email: email.trim(),
        })
        .send<AuthInfoResponse>();

      if (res.ok) {
        window.dispatchEvent(new Event("njbv-auth-updated"));
        toast.success("Alterações da conta salvas com sucesso!");
      } else {
        toast.error(
          res.error.type === "http" && res.error.status === 409
            ? "Este e-mail já está em uso."
            : "Não foi possível atualizar a conta."
        );
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePessoa(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const cpfNumerico = pessoaForm.cpf.replace(/\D/g, "");
    const ufLimpa = pessoaForm.uf.trim().toUpperCase();

    if (!pessoaForm.nome.trim()) {
      toast.warning("Informe o nome completo.");
      return;
    }
    if (cpfNumerico.length !== 11) {
      toast.warning("Informe um CPF com 11 dígitos.");
      return;
    }
    if (!pessoaForm.dataNascimento) {
      toast.warning("Informe a data de nascimento.");
      return;
    }
    if (!pessoaForm.sexo) {
      toast.warning("Selecione o sexo.");
      return;
    }
    if (ufLimpa && ufLimpa.length !== 2) {
      toast.warning("A UF deve ter 2 letras.");
      return;
    }

    const metodo = pessoaVinculadaId ? "PATCH" : "POST";

    setSavingPessoa(true);
    try {
      const res = await req(`${API_URL}/auth/pessoa`, metodo)
        .auth()
        .json({
          nome: pessoaForm.nome.trim(),
          cpf: cpfNumerico,
          dataNascimento: pessoaForm.dataNascimento,
          sexo: pessoaForm.sexo,
          telefone: pessoaForm.telefone.trim() || null,
          email: pessoaForm.email.trim() || null,
          endereco: pessoaForm.endereco.trim() || null,
          municipio: pessoaForm.municipio.trim() || null,
          uf: ufLimpa || null,
          departamentoId: pessoaForm.departamentoId
            ? Number(pessoaForm.departamentoId)
            : null,
          cursoId: pessoaForm.cursoId ? Number(pessoaForm.cursoId) : null,
          matricula: pessoaForm.matricula.trim() || null,
          periodoAtual: pessoaForm.periodoAtual
            ? Number(pessoaForm.periodoAtual)
            : null,
          dataIngresso: pessoaForm.dataIngresso || null,
          vinculo: pessoaForm.vinculo.trim() || null,
        })
        .send<AuthInfoResponse>();

      if (res.ok) {
        const parsed = res.value.getJson();
        if (parsed.ok && parsed.value.pessoa) {
          setPessoaVinculadaId(parsed.value.pessoa.id);
          setPessoaForm(pessoaToForm(parsed.value.pessoa));
        }
        window.dispatchEvent(new Event("njbv-auth-updated"));
        toast.success(
          pessoaVinculadaId
            ? "Dados da pessoa atualizados com sucesso!"
            : "Pessoa criada e vinculada à sua conta com sucesso!"
        );
      } else {
        const fallback = pessoaVinculadaId
          ? "Não foi possível atualizar os dados da pessoa."
          : "Não foi possível criar e vincular a pessoa.";
        toast.error(
          res.error.type === "http"
            ? extrairMensagemErro(res.error.message, fallback)
            : res.error.message || fallback
        );
      }
    } finally {
      setSavingPessoa(false);
    }
  }

  function handleChangePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.warning("Preencha todos os campos de senha.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.warning("A nova senha e a confirmação não conferem.");
      return;
    }
    toast.info("Alteração de senha ainda não está habilitada na API.");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  return (
    <AppShell>
      <PageHeader
        title="Configurações"
        description="Gerencie sua conta, dados pessoais vinculados, preferências e aparência"
      />

      {/* CONTA E SEGURANÇA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 app-section-gap">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5">
              <User className="size-5 text-primary" />
              Conta de Acesso
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="perfil-email">E-mail</Label>
                <Input
                  id="perfil-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@email.com"
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="perfil-cargo">Cargo</Label>
                <Input
                  id="perfil-cargo"
                  value={role}
                  disabled
                  placeholder="Tipo de usuário"
                />
              </div>

              <div className="pt-1">
                <Button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full sm:w-auto"
                >
                  <Save className="size-4" />
                  {savingProfile ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5">
              <Shield className="size-5 text-primary" />
              Segurança
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleChangePassword}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor="senha-atual">Senha Atual</Label>
                <Input
                  id="senha-atual"
                  type="password"
                  placeholder="********"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="nova-senha">Nova Senha</Label>
                <Input
                  id="nova-senha"
                  type="password"
                  placeholder="********"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="confirmar-senha">Confirmar Senha</Label>
                <Input
                  id="confirmar-senha"
                  type="password"
                  placeholder="********"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <div className="pt-1">
                <Button type="submit" className="w-full sm:w-auto">
                  Alterar Senha
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* PESSOA VINCULADA À CONTA */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2.5">
              <UserCheck className="size-5 text-primary" />
              Dados Pessoais (Pessoa Vinculada)
            </CardTitle>
            <CardDescription className="mt-1">
              {pessoaVinculadaId
                ? "Edite as informações pessoais e acadêmicas vinculadas à sua conta."
                : "Esta conta ainda não possui uma pessoa vinculada. Preencha os dados abaixo para criar e vincular seu perfil pessoal."}
            </CardDescription>
          </div>

          {!loadingPessoa && (
            <Badge variant={pessoaVinculadaId ? "success" : "warning"}>
              {pessoaVinculadaId ? "Pessoa vinculada" : "Não vinculada"}
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          {loadingPessoa ? (
            <p className="text-sm text-muted-foreground">
              Carregando dados pessoais...
            </p>
          ) : (
            <form onSubmit={handleSavePessoa} className="flex flex-col gap-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-2">
                  <Label htmlFor="pessoa-nome">Nome completo *</Label>
                  <Input
                    id="pessoa-nome"
                    value={pessoaForm.nome}
                    onChange={(e) => updatePessoaField("nome", e.target.value)}
                    placeholder="Seu nome completo"
                    maxLength={200}
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="pessoa-cpf">CPF *</Label>
                  <Input
                    id="pessoa-cpf"
                    inputMode="numeric"
                    value={pessoaForm.cpf}
                    onChange={(e) => updatePessoaField("cpf", e.target.value)}
                    placeholder="Somente números"
                    maxLength={14}
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="pessoa-nascimento">
                    Data de nascimento *
                  </Label>
                  <Input
                    id="pessoa-nascimento"
                    type="date"
                    value={pessoaForm.dataNascimento}
                    onChange={(e) =>
                      updatePessoaField("dataNascimento", e.target.value)
                    }
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="pessoa-sexo">Sexo *</Label>
                  <Select
                    id="pessoa-sexo"
                    value={pessoaForm.sexo}
                    onChange={(e) => updatePessoaField("sexo", e.target.value)}
                    required
                  >
                    <option value="">Selecione</option>
                    <option value="F">Feminino</option>
                    <option value="M">Masculino</option>
                    <option value="OUTRO">Outro</option>
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="pessoa-telefone">Telefone</Label>
                  <Input
                    id="pessoa-telefone"
                    type="tel"
                    value={pessoaForm.telefone}
                    onChange={(e) =>
                      updatePessoaField("telefone", e.target.value)
                    }
                    placeholder="(00) 00000-0000"
                    maxLength={20}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="pessoa-email">E-mail de contato</Label>
                  <Input
                    id="pessoa-email"
                    type="email"
                    value={pessoaForm.email}
                    onChange={(e) => updatePessoaField("email", e.target.value)}
                    placeholder="contato@email.com"
                    maxLength={150}
                  />
                </div>

                <div className="flex flex-col gap-2 sm:col-span-2">
                  <Label htmlFor="pessoa-endereco">Endereço</Label>
                  <Input
                    id="pessoa-endereco"
                    value={pessoaForm.endereco}
                    onChange={(e) =>
                      updatePessoaField("endereco", e.target.value)
                    }
                    placeholder="Rua, número, bairro"
                  />
                </div>

                <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-2">
                  <Label htmlFor="pessoa-municipio">Município</Label>
                  <Input
                    id="pessoa-municipio"
                    value={pessoaForm.municipio}
                    onChange={(e) =>
                      updatePessoaField("municipio", e.target.value)
                    }
                    maxLength={100}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="pessoa-uf">UF</Label>
                  <Input
                    id="pessoa-uf"
                    value={pessoaForm.uf}
                    onChange={(e) =>
                      updatePessoaField("uf", e.target.value.toUpperCase())
                    }
                    placeholder="BA"
                    maxLength={2}
                  />
                </div>
              </div>

              <Separator />

              <div className="flex flex-col gap-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Informações acadêmicas (opcional)
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="pessoa-matricula">Matrícula</Label>
                    <Input
                      id="pessoa-matricula"
                      value={pessoaForm.matricula}
                      onChange={(e) =>
                        updatePessoaField("matricula", e.target.value)
                      }
                      placeholder="Ex.: 20260001 ou PROF001"
                      maxLength={30}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="pessoa-vinculo">Vínculo</Label>
                    <Input
                      id="pessoa-vinculo"
                      value={pessoaForm.vinculo}
                      onChange={(e) =>
                        updatePessoaField("vinculo", e.target.value)
                      }
                      placeholder="Ex.: Bolsista, Professor efetivo"
                      maxLength={80}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="pessoa-departamento">Departamento</Label>
                    <Select
                      id="pessoa-departamento"
                      value={pessoaForm.departamentoId}
                      onChange={(e) =>
                        updatePessoaField("departamentoId", e.target.value)
                      }
                    >
                      <option value="">Nenhum departamento</option>
                      {departamentos.map((dep) => (
                        <option key={dep.id} value={dep.id}>
                          {dep.nome} ({dep.sigla})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="pessoa-curso">Curso</Label>
                    <Select
                      id="pessoa-curso"
                      value={pessoaForm.cursoId}
                      onChange={(e) =>
                        updatePessoaField("cursoId", e.target.value)
                      }
                    >
                      <option value="">Nenhum curso</option>
                      {cursos.map((curso) => (
                        <option key={curso.id} value={curso.id}>
                          {curso.nome}
                          {curso.sigla ? ` (${curso.sigla})` : ""}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="pessoa-periodo">Período atual</Label>
                    <Input
                      id="pessoa-periodo"
                      type="number"
                      min={1}
                      max={20}
                      value={pessoaForm.periodoAtual}
                      onChange={(e) =>
                        updatePessoaField("periodoAtual", e.target.value)
                      }
                      placeholder="Ex.: 5"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="pessoa-ingresso">Data de ingresso</Label>
                    <Input
                      id="pessoa-ingresso"
                      type="date"
                      value={pessoaForm.dataIngresso}
                      onChange={(e) =>
                        updatePessoaField("dataIngresso", e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <Button
                  type="submit"
                  disabled={savingPessoa}
                  className="w-full sm:w-auto"
                >
                  <Save className="size-4" />
                  {savingPessoa
                    ? "Salvando..."
                    : pessoaVinculadaId
                      ? "Salvar Dados da Pessoa"
                      : "Criar e Vincular Pessoa"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* PREFERÊNCIAS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 app-section-gap">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5">
              <Bell className="size-5 text-primary" />
              Notificações
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col divide-y divide-border">
            <ToggleRow
              id="notif-sistema"
              title="Receber notificações"
              description="Atualizações gerais do sistema"
              checked={notifs.systemUpdates}
              onCheckedChange={(checked) => {
                updateNotif("systemUpdates", checked);
                toast.success(
                  checked
                    ? "Notificações do sistema ativadas."
                    : "Notificações do sistema desativadas."
                );
              }}
            />

            <ToggleRow
              id="notif-consultas"
              title="Alertas de consultas"
              description="Avisos automáticos de agendamentos"
              checked={notifs.appointmentAlerts}
              onCheckedChange={(checked) => {
                updateNotif("appointmentAlerts", checked);
                toast.success(
                  checked
                    ? "Alertas de consultas ativados."
                    : "Alertas de consultas desativados."
                );
              }}
            />

            <ToggleRow
              id="notif-emails"
              title="E-mails administrativos"
              description="Relatórios e indicadores de desempenho"
              checked={notifs.adminEmails}
              onCheckedChange={(checked) => {
                updateNotif("adminEmails", checked);
                toast.success(
                  checked
                    ? "E-mails administrativos ativados."
                    : "E-mails administrativos desativados."
                );
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2.5">
              <Moon className="size-5 text-primary" />
              Aparência
            </CardTitle>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                resetAppearance();
                toast.success("Aparência restaurada para o padrão.");
              }}
            >
              <RotateCcw className="size-3.5" />
              Padrão
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col divide-y divide-border">
            <ToggleRow
              id="aparencia-dark"
              title="Modo Escuro"
              description="Ativar tema escuro em todo o sistema"
              checked={settings.darkMode}
              onCheckedChange={(checked) => {
                setDarkMode(checked);
                toast.success(
                  checked ? "Modo escuro ativado." : "Modo claro ativado."
                );
              }}
            />

            <ToggleRow
              id="aparencia-animacoes"
              title="Animações"
              description="Ativar transições, efeitos visuais e animações de gráficos"
              checked={settings.animations}
              onCheckedChange={(checked) => {
                setAnimations(checked);
                toast.success(
                  checked ? "Animações ativadas." : "Animações desativadas."
                );
              }}
            />

            <ToggleRow
              id="aparencia-compacto"
              title="Compactar Layout"
              description="Reduzir espaçamentos internos para exibir mais conteúdo"
              checked={settings.compactLayout}
              onCheckedChange={(checked) => {
                setCompactLayout(checked);
                toast.success(
                  checked
                    ? "Layout compacto ativado."
                    : "Layout padrão restaurado."
                );
              }}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function ToggleRow({
  id,
  title,
  description,
  checked,
  onCheckedChange,
}: {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 first:pt-1 last:pb-1">
      <div className="min-w-0">
        <Label htmlFor={id} className="cursor-pointer text-sm font-semibold">
          {title}
        </Label>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </div>

      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-label={title}
      />
    </div>
  );
}
