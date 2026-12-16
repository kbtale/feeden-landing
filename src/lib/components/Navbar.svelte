<script lang="ts">
  import {
    Drawer,
    DrawerBackdrop,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerTitle,
    DrawerTrigger,
  } from "@ui-sdk/svelte/drawer";
  import { KICK_URL } from "../data/feeden";
  import { getI18n } from "../i18n/store.svelte";
  import type { KickStreamStatus } from "../utils/kickStatus";
  import LanguageSwitch from "./LanguageSwitch.svelte";
  import SocialIcons from "./SocialIcons.svelte";

  interface Props {
    status?: KickStreamStatus;
    checking?: boolean;
    currentPath?: string;
    onNavigate?: (path: string) => void;
  }

  let { currentPath = "/", onNavigate }: Props = $props();
  const i18n = getI18n();

  let isAtTop = $state(true);
  let drawerOpen = $state(false);
  let activeSection = $state<string>("");

  const isAwardsPage = $derived(
    currentPath === "/awards" || currentPath.startsWith("/awards/"),
  );

  const sectionIds = ["en-vivo", "stream", "comunidad", "redes"] as const;

  $effect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const updateScroll = () => {
      isAtTop = window.scrollY <= 24;
      if (isAwardsPage) {
        activeSection = "awards";
        return;
      }
      let current = "";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) {
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.top <= 160 && rect.bottom > 100) {
          current = id;
        }
      }
      activeSection = current;
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
    };
  });

  const navLinks = $derived([
    {
      id: "en-vivo",
      href: isAwardsPage ? "/#en-vivo" : "#en-vivo",
      label: i18n.t.nav.live,
      isRoute: false,
    },
    {
      id: "stream",
      href: isAwardsPage ? "/#stream" : "#stream",
      label: i18n.t.nav.stream,
      isRoute: false,
    },
    {
      id: "comunidad",
      href: isAwardsPage ? "/#comunidad" : "#comunidad",
      label: i18n.t.nav.community,
      isRoute: false,
    },
    {
      id: "redes",
      href: isAwardsPage ? "/#redes" : "#redes",
      label: i18n.t.nav.socials,
      isRoute: false,
    },
    {
      id: "awards",
      href: "/awards",
      label: i18n.t.nav.awards,
      isRoute: true,
    },
  ]);

  function handleNavClick(event: MouseEvent, href: string) {
    drawerOpen = false;
    if (!onNavigate || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    if (href === "/awards" || href === "/") {
      event.preventDefault();
      onNavigate(href);
      return;
    }
    if (isAwardsPage && href.startsWith("/#")) {
      event.preventDefault();
      onNavigate(href);
    }
  }
</script>

<header
  data-top={isAtTop ? "true" : "false"}
  class="fdn-navbar fixed inset-x-0 top-0 z-40 h-[var(--nav-height)] pt-[env(safe-area-inset-top,0px)] transition-[background-color,border-color] duration-[var(--dur-state)] ease-[var(--ease-fdn)]"
>
  <div class="fdn-container flex h-full items-center justify-between gap-4">
    <a
      href={isAwardsPage ? "/" : "#inicio"}
      onclick={(event) => handleNavClick(event, isAwardsPage ? "/" : "#inicio")}
      aria-label={i18n.t.a11y.brandHome}
      class="inline-flex min-h-11 shrink-0 items-center gap-2.5 text-off-white no-underline"
    >
      <img
        src="/logo-fdn.webp"
        alt={i18n.t.hero.logoAlt}
        width="26"
        height="26"
        class="h-[26px] w-[26px] shrink-0 object-contain"
      />
      <span
        class="font-display text-[21px] leading-none font-bold tracking-[-0.03em]"
        translate="no"
      >
        feeden
      </span>
    </a>

    <nav
      aria-label={i18n.t.a11y.mainNav}
      class="hidden items-center gap-7 bar:flex wide:gap-9"
    >
      <ul class="flex items-center gap-6 wide:gap-8">
        {#each navLinks as link (link.id)}
          <li>
            <a
              href={link.href}
              onclick={(event) => handleNavClick(event, link.href)}
              aria-current={link.isRoute && isAwardsPage ? "page" : undefined}
              class="fdn-nav-link inline-flex min-h-9 items-center font-mono text-[14px] leading-none no-underline transition-colors duration-150 {activeSection === link.id || (link.isRoute && isAwardsPage)
                ? 'text-fdn-lime'
                : 'text-warm-stone'}"
            >
              {link.label}
            </a>
          </li>
        {/each}
      </ul>

      <div class="flex items-center gap-3">
        <LanguageSwitch />

        <a
          href={KICK_URL}
          target="_blank"
          rel="noopener noreferrer"
          class="fdn-btn-primary !min-h-[32px] !px-4 !text-[13px]"
        >
          <span>{i18n.t.nav.watchKick}</span>
        </a>
      </div>
    </nav>

    <div class="flex items-center gap-2 bar:hidden">
      <Drawer bind:open={drawerOpen} side="right">
        <DrawerTrigger
          aria-label={i18n.t.a11y.openMenu}
          class="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-off-white transition-opacity duration-150 active:opacity-70"
        >
          <SocialIcons name="menu" size={22} />
        </DrawerTrigger>
        <DrawerBackdrop />
        <DrawerContent
          class="flex h-[100dvh] w-full max-w-none flex-col bg-obsidian px-5 pt-[env(safe-area-inset-top,0px)] pb-[calc(24px+env(safe-area-inset-bottom,0px))] text-off-white"
        >
          <div class="flex h-[54px] items-center justify-between border-b border-off-white/12">
            <div class="flex items-center gap-2.5">
              <img
                src="/logo-fdn.webp"
                alt=""
                width="26"
                height="26"
                class="h-[26px] w-[26px] shrink-0 object-contain"
              />
              <DrawerTitle class="font-display text-[21px] leading-none font-bold tracking-[-0.03em]">
                {i18n.t.a11y.mobileNavTitle}
              </DrawerTitle>
              <DrawerDescription class="sr-only">
                {i18n.t.a11y.mobileNavDescription}
              </DrawerDescription>
            </div>

            <DrawerClose
              aria-label={i18n.t.a11y.closeMenu}
              class="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-off-white"
            >
              <SocialIcons name="close" size={22} />
            </DrawerClose>
          </div>

          <nav aria-label={i18n.t.a11y.mainNav} class="mt-2">
            <ul class="divide-y divide-off-white/12 border-b border-off-white/12">
              {#each navLinks as link (link.id)}
                <li>
                  <a
                    href={link.href}
                    onclick={(event) => handleNavClick(event, link.href)}
                    aria-current={link.isRoute && isAwardsPage ? "page" : undefined}
                    class="flex min-h-[58px] items-center font-mono text-[18px] no-underline {link.isRoute && isAwardsPage
                      ? 'text-fdn-lime'
                      : 'text-off-white'}"
                  >
                    {link.label}
                  </a>
                </li>
              {/each}
            </ul>
          </nav>

          <div class="mt-6 flex items-center justify-between gap-4">
            <a
              href={KICK_URL}
              target="_blank"
              rel="noopener noreferrer"
              class="fdn-btn-primary w-[214px]"
            >
              <span>{i18n.t.nav.watchKick}</span>
            </a>
            <LanguageSwitch />
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  </div>

  <div class="fdn-nav-rule" aria-hidden="true"></div>
</header>
