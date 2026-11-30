"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
  icon: string;
  disabled?: boolean;
};

type NavGroup = {
  label: string;
  icon: string;
  children: (NavItem | NavGroup)[];
};

const NAV: (NavItem | NavGroup)[] = [
  { href: "/painel", label: "Início", icon: "🏠" },
  {
    label: "Registros",
    icon: "🧾",
    children: [
      { href: "/cadastros", label: "Usuários", icon: "🙍" },
      { href: "/veiculos", label: "Veículos", icon: "🚗" },
      { href: "/enderecos", label: "Endereços", icon: "📍" },
    ],
  },
  {
    label: "Documentos",
    icon: "📄",
    children: [
      {
        label: "Usuários",
        icon: "🙍",
        children: [{ href: "/documentos/usuarios/cnh", label: "CNH", icon: "🪪" }],
      },
      {
        label: "Veículos",
        icon: "🚗",
        children: [{ href: "/documentos/veiculos/crlv", label: "CRLV", icon: "📄" }],
      },
    ],
  },
  { href: "/api-docs", label: "API", icon: "🔌" },
  { href: "/relatorios", label: "Relatórios", icon: "📊" },
  { href: "/saldo", label: "Saldo", icon: "💰" },
];

function isGroup(item: NavItem | NavGroup): item is NavGroup {
  return "children" in item;
}

// Um grupo "tem filho ativo" se a rota atual bater com um NavItem em
// qualquer profundidade abaixo dele — precisa descer recursivamente porque
// agora um grupo pode conter outro grupo (Documentos > Usuários > CNH).
function groupHasActiveChild(group: NavGroup, pathname: string): boolean {
  return group.children.some((child) =>
    isGroup(child) ? groupHasActiveChild(child, pathname) : pathname === child.href,
  );
}

function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={item.disabled ? "#" : item.href}
      aria-disabled={item.disabled}
      onClick={() => !item.disabled && onNavigate()}
      className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        item.disabled
          ? "cursor-not-allowed text-steel-ink-muted/50"
          : active
            ? "bg-accent text-accent-ink"
            : "text-steel-ink-muted hover:bg-steel-elevated hover:text-steel-ink"
      }`}
    >
      <span>{item.icon}</span>
      {item.label}
      {item.disabled && (
        <span className="ml-auto text-[10px] uppercase text-steel-ink-muted/50">
          em breve
        </span>
      )}
    </Link>
  );
}

function NavGroupItem({
  group,
  pathname,
  onNavigate,
  depth = 0,
}: {
  group: NavGroup;
  pathname: string;
  onNavigate: () => void;
  depth?: number;
}) {
  const [open, setOpen] = useState(groupHasActiveChild(group, pathname));

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
          open ? "text-accent" : "text-white hover:text-steel-ink"
        }`}
      >
        <span>{group.icon}</span>
        {group.label}
        <span className={`ml-auto text-[10px] transition-transform ${open ? "rotate-90" : ""}`}>
          ▶
        </span>
      </button>
      {open && (
        <div className="ml-4 flex flex-col gap-1 border-l border-steel-line pl-2">
          {group.children.map((child) =>
            isGroup(child) ? (
              <NavGroupItem
                key={child.label}
                group={child}
                pathname={pathname}
                onNavigate={onNavigate}
                depth={depth + 1}
              />
            ) : (
              <NavLink
                key={child.href}
                item={child}
                active={pathname === child.href}
                onNavigate={onNavigate}
              />
            ),
          )}
        </div>
      )}
    </div>
  );
}

export default function Sidebar({
  isAdmin,
  open,
  onClose,
}: {
  isAdmin: boolean;
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  const items: (NavItem | NavGroup)[] = isAdmin
    ? [...NAV, { href: "/membros", label: "Membros", icon: "👥" }]
    : NAV;

  return (
    <>
      {/* Overlay — só aparece no mobile/tablet quando o menu está aberto */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
          aria-hidden
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 max-w-[80vw] flex-col bg-steel px-4 py-6 transition-transform duration-200 ease-in-out lg:z-20 lg:w-60 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-accent" aria-hidden />
            <span className="text-lg font-semibold tracking-tight text-steel-ink">
              AUTOSAVE
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="rounded-md p-1 text-steel-ink-muted hover:bg-steel-elevated hover:text-steel-ink lg:hidden"
          >
            ✕
          </button>
        </div>

        <nav className="flex flex-col gap-1 overflow-y-auto">
          {items.map((item) =>
            isGroup(item) ? (
              <NavGroupItem
                key={item.label}
                group={item}
                pathname={pathname}
                onNavigate={onClose}
              />
            ) : (
              <NavLink
                key={item.href}
                item={item}
                active={pathname === item.href}
                onNavigate={onClose}
              />
            ),
          )}
        </nav>
      </aside>
    </>
  );
}
