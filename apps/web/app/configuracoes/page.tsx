"use client";

import { useEffect, useState, type FormEvent } from "react";
import { User, Bell, Shield, Moon, Save, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { API_URL, getWithAuth, req } from "@/app/common";
import { AppShell, PageHeader } from "@/components/AppShell";
import { useAppearance } from "@/components/AppearanceProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

type NotificationPrefs = {
  systemUpdates: boolean;
  appointmentAlerts: boolean;
  adminEmails: boolean;
};

const NOTIF_STORAGE_KEY = "njbv-notifications";

const DEFAULT_NOTIFS: NotificationPrefs = {
  systemUpdates: true,
  appointmentAlerts: true,
  adminEmails: false,
};

export default function Configuracoes() {
  const {
    settings,
    setDarkMode,
    setAnimations,
    setCompactLayout,
    resetAppearance,
  } = useAppearance();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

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

    async function loadUser() {
      try {
        const response = await getWithAuth(`${API_URL}/auth/info`);
        if (!response.ok) return;
        const data = await response.json();
        setName(data.name ?? "");
        setEmail(data.email ?? "");
        setCpf(data.cpf ?? "");
        setPhone(data.phone ?? "");
        setRole(data.tipo ?? "");
      } catch (error) {
        console.log(error);
      }
    }

    loadUser();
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

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.warning("Informe nome e e-mail.");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await req(`${API_URL}/auth/info`, "PATCH")
        .auth()
        .json({
          name: name.trim(),
          email: email.trim(),
          ...(cpf.trim() ? { cpf: cpf.trim() } : {}),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
        })
        .send<object>();

      if (res.ok) {
        toast.success("Alterações do perfil salvas com sucesso!");
      } else {
        toast.error("Não foi possível atualizar o perfil.");
      }
    } finally {
      setSavingProfile(false);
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
        description="Gerencie preferências, aparência e segurança da conta"
      />

      {/* PERFIL E SEGURANÇA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 app-section-gap">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2.5">
              <User className="size-5 text-primary" />
              Perfil
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="perfil-nome">Nome</Label>
                <Input
                  id="perfil-nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                />
              </div>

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
