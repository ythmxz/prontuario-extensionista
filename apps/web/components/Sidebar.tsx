"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  FileText,
  BarChart2,
  Calendar,
  User,
  Settings,
  Menu,
  X,
  LogOut,
  HeartHandshake,
  Users,
  UserCheck,
  ClipboardCheck,
  FolderOpen,
} from "lucide-react";

import { API_URL, getWithAuth, useLogOut } from "@/app/common";
import { cn } from "@/lib/utils";

type NavItem = {
  title: string;
  icon: ReactNode;
  href: string;
};

type AuthInfo = {
  email?: string;
  tipo?: string;
  pessoa?: {
    nome?: string | null;
  } | null;
};

const mainItems: NavItem[] = [
  {
    title: "Início",
    icon: <Home className="size-4 shrink-0" />,
    href: "/dashboard",
  },
  {
    title: "Prontuários",
    icon: <FileText className="size-4 shrink-0" />,
    href: "/prontuarios",
  },
  {
    title: "Agenda",
    icon: <Calendar className="size-4 shrink-0" />,
    href: "/agenda",
  },
  {
    title: "Pacientes",
    icon: <User className="size-4 shrink-0" />,
    href: "/pacientes",
  },
  {
    title: "Relatórios",
    icon: <BarChart2 className="size-4 shrink-0" />,
    href: "/relatorios",
  },
  {
    title: "Configurações",
    icon: <Settings className="size-4 shrink-0" />,
    href: "/configuracoes",
  },
];

const managementItems: NavItem[] = [
  {
    title: "Ações",
    icon: <HeartHandshake className="size-4 shrink-0" />,
    href: "/acoes",
  },
  {
    title: "Equipe",
    icon: <Users className="size-4 shrink-0" />,
    href: "/equipe",
  },
  {
    title: "Membros",
    icon: <UserCheck className="size-4 shrink-0" />,
    href: "/membros",
  },
  {
    title: "Participações",
    icon: <ClipboardCheck className="size-4 shrink-0" />,
    href: "/participacoes",
  },
  {
    title: "Documentos",
    icon: <FolderOpen className="size-4 shrink-0" />,
    href: "/documentos",
  },
];

function formatarPerfil(tipo: string): string {
  switch (tipo) {
    case "GERENTE":
      return "Gerente";
    case "PROFESSOR":
      return "Professor";
    case "MONITOR":
      return "Monitor";
    default:
      return tipo;
  }
}

export default function Sidebar() {
  const pathname = usePathname();
  const logOut = useLogOut();

  const [userName, setUserName] = useState("");
  const [userType, setUserType] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function loadData() {
      try {
        const response = await getWithAuth(`${API_URL}/auth/info`, {
          cache: "no-store",
        });

        if (!response.ok) {
          if (ativo && response.status === 401) {
            setUserName("");
            setUserType("");
          }

          return;
        }

        const json = (await response.json()) as AuthInfo;

        if (!ativo) return;

        setUserName(
          json.pessoa?.nome?.trim() ||
            json.email ||
            "Usuário",
        );

        setUserType(json.tipo ?? "");
      } catch (error) {
        if (ativo) {
          console.error("Erro ao carregar informações do usuário:", error);
        }
      }
    }

    loadData();

    const handleAuthUpdated = () => {
      loadData();
    };

    window.addEventListener("njbv-auth-updated", handleAuthUpdated);

    return () => {
      ativo = false;
      window.removeEventListener(
        "njbv-auth-updated",
        handleAuthUpdated,
      );
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const userInitial = userName.trim()
    ? userName.trim().charAt(0).toUpperCase()
    : "N";

  const perfilFormatado = formatarPerfil(userType);

  // O gerenciamento de membros é exclusivo do GERENTE.
  const visibleManagementItems = managementItems.filter(
    (item) => item.href !== "/membros" || userType === "GERENTE",
  );

  const renderLink = (item: NavItem) => {
    const isActive =
      pathname === item.href ||
      (Boolean(pathname) && pathname.startsWith(`${item.href}/`));

    return (
      <li key={item.href}>
        <Link
          href={item.href}
          onClick={() => setMobileOpen(false)}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "flex w-full items-center gap-3 rounded-2xl px-4 app-sidebar-item text-sm font-medium text-white/90 transition-all",
            isActive
              ? "njbv-nav-active text-white font-semibold"
              : "hover:bg-white/10 hover:text-white",
          )}
        >
          {item.icon}
          <span className="truncate">{item.title}</span>
        </Link>
      </li>
    );
  };

  return (
    <>
      {/* Barra superior mobile */}
      <header className="njbv-mobile-bar-bg fixed inset-x-0 top-0 z-40 flex h-15 items-center justify-between gap-3 px-4 text-white shadow-md lg:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu de navegação"
            aria-expanded={mobileOpen}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white transition-colors hover:bg-white/20 cursor-pointer"
          >
            <Menu className="size-5" />
          </button>

          <span className="truncate text-base font-bold tracking-tight">
            Prontuário NJBV
          </span>
        </div>

        <div
          aria-label={`${userName || "Usuário"} - ${perfilFormatado || "Perfil não identificado"}`}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-bold text-white"
        >
          {userInitial}
        </div>
      </header>

      {/* Overlay mobile */}
      <div
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
        className={cn(
          "fixed inset-0 z-45 bg-slate-950/60 backdrop-blur-[1px] transition-opacity lg:hidden",
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
      />

      {/* Barra lateral */}
      <aside
        className={cn(
          "njbv-sidebar-bg fixed top-0 left-0 z-50 flex h-dvh w-[min(272px,84vw)] flex-col justify-between gap-4 overflow-y-auto px-5 py-6 text-white shadow-2xl transition-transform duration-200 lg:w-66 lg:translate-x-0 lg:shadow-none border-r border-white/10",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between gap-3 px-1">
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white"
            >
              <span className="inline-flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff5a00] to-[#ff6f1a] text-xs font-extrabold shadow-sm">
                NJ
              </span>

              <span>Prontuário NJBV</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Fechar menu de navegação"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white transition-colors hover:bg-white/20 lg:hidden cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>

          <nav
            aria-label="Navegação principal"
            className="flex flex-col gap-5"
          >
            <ul className="flex flex-col gap-1.5">
              {mainItems.map(renderLink)}
            </ul>

            <div className="flex flex-col gap-1.5">
              <p className="px-4 text-[11px] font-semibold uppercase tracking-wider text-white/45">
                Extensão
              </p>

              <ul className="flex flex-col gap-1">
                {visibleManagementItems.map(renderLink)}
              </ul>
            </div>
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/12 pt-4">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              logOut();
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-4 app-sidebar-item text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <LogOut className="size-4 shrink-0" />
            <span>Sair da conta</span>
          </button>

          <div className="flex items-center gap-3 px-2">
            <div className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-bold text-white">
              {userInitial}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {userName || "Carregando usuário..."}
              </p>

              {userType && (
                <p className="truncate text-xs text-white/65">
                  {perfilFormatado}
                </p>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}