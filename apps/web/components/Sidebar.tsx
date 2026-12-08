"use client";

import { useEffect, useState, ReactNode } from "react";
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
} from "lucide-react";

import styles from "@/app/dashboard/dashboard.module.css";
import { API_URL, getWithAuth, useLogOut } from "@/app/common";

/**
 * Item na barra de navegação lateral.
 */
type NavItem = {
  title: string;
  icon: ReactNode;
  href?: string;
  onClick?: () => void;
};

/**
 * Barra de navegação lateral do aplicativo. Contém as rotas principais e algumas informações sobre a conta.
 */
export default function Sidebar() {
  const pathname = usePathname();
  const logOut = useLogOut();
  const [userName, setUserName] = useState<string>("");
  const [userType, setUserType] = useState<string>("");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const response = await getWithAuth(`${API_URL}/auth/info`);

        if (!response.ok) {
          console.log("TODO: handle error");
          return;
        }

        const json = await response.json();
        setUserName(json.name);
        setUserType(json.tipo);
      } catch (error) {
        console.log(error);
      }
    }

    loadData();
  }, []);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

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

  const userInitial = userName.trim() ? userName.trim().charAt(0).toUpperCase() : "N";

  const items: NavItem[] = [
    { title: "Início 🚧", icon: <Home size={18} />, href: "/dashboard" },
    { title: "Prontuários", icon: <FileText size={18} />, href: "/prontuarios" },
    { title: "Relatórios 🚧", icon: <BarChart2 size={18} />, href: "/relatorios" },
    { title: "Agenda", icon: <Calendar size={18} />, href: "/agenda" },
    { title: "Pacientes", icon: <User size={18} />, href: "/pacientes" },
    { title: "Configurações 🚧", icon: <Settings size={18} />, href: "/configuracoes" },

    // rotas experimentais / de teste
    { title: "HomeFidelis ❗", icon: <Home size={18} />, href: "/home" },
    { title: "Sair da conta ❗", icon: <LogOut size={18} />, onClick: logOut },
  ];

  return (
    <>
      <header className={styles.mobileBar}>
        <div className={styles.mobileBarLeft}>
          <button
            type="button"
            className={styles.menuToggle}
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu de navegação"
            aria-expanded={mobileOpen}
          >
            <Menu size={22} />
          </button>

          <span className={styles.mobileBrand}>Prontuário NJBV</span>
        </div>

        <div className={styles.avatar} aria-hidden="true">
          {userInitial}
        </div>
      </header>

      <div
        className={`${styles.overlay} ${mobileOpen ? styles.overlayVisible : ""}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <aside className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ""}`}>
        <div>
          <div className={styles.sidebarHeader}>
            <div className={styles.logo}>
              <span>Prontuário NJBV</span>
            </div>

            <button
              type="button"
              className={styles.closeBtn}
              onClick={() => setMobileOpen(false)}
              aria-label="Fechar menu de navegação"
            >
              <X size={20} />
            </button>
          </div>

          <ul className={styles.menu}>
            {items.map((i) => {
              const isActive =
                !!i.href &&
                (pathname === i.href || (pathname && pathname.startsWith(`${i.href}/`)));

              if (i.href) {
                return (
                  <li key={i.title} className={isActive ? styles.active : undefined}>
                    <Link
                      href={i.href}
                      onClick={() => {
                        setMobileOpen(false);
                        i.onClick?.();
                      }}
                    >
                      {i.icon}
                      <span>{i.title}</span>
                    </Link>
                  </li>
                );
              }

              return (
                <li key={i.title}>
                  <button
                    type="button"
                    className={styles.menuButton}
                    onClick={() => {
                      setMobileOpen(false);
                      i.onClick?.();
                    }}
                  >
                    {i.icon}
                    <span>{i.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className={styles.user}>
          <div className={styles.avatar}>{userInitial}</div>

          <div className={styles.userInfo}>
            <strong>{userName}</strong>
            <p style={{ fontSize: 12 }}>{userType}</p>
          </div>
        </div>
      </aside>
    </>
  );
}
