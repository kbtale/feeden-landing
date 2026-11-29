<script lang="ts">
  import { KICK_URL } from "../data/feeden";
  import { getI18n } from "../i18n/store.svelte";

  const i18n = getI18n();
</script>

<section class="pt-14 pb-14 stack:pt-24 stack:pb-20">
  <div class="fdn-rail-frame">
    <div class="flex flex-col stack:flex-row">
      <div class="flex w-full flex-col justify-between gap-9 bg-fdn-lime px-6 py-12 text-obsidian stack:w-[70%] stack:px-11 stack:py-16">
        <h2 class="max-w-[12ch] font-display text-[clamp(44px,6vw,88px)] leading-[0.88] font-bold tracking-[-0.025em] text-obsidian">
          {i18n.t.closing.heading}
        </h2>

        <div>
          <a
            href={KICK_URL}
            target="_blank"
            rel="noopener noreferrer"
            class="fdn-btn-dark w-full panel:w-[214px]"
          >
            <span>{i18n.t.closing.cta}</span>
          </a>
        </div>
      </div>

      <div
        class="hidden flex-col items-center justify-center gap-6 border-l border-obsidian/15 bg-obsidian p-10 text-off-white stack:flex stack:w-[30%]"
      >
        <img
          src="/logo-fdn.webp"
          alt={i18n.t.closing.emblemAlt}
          width="148"
          height="148"
          loading="lazy"
          class="h-36 w-36 object-contain"
        />

        <a
          href={KICK_URL}
          target="_blank"
          rel="noopener noreferrer"
          class="text-sm font-medium text-off-white/75 underline decoration-fdn-lime/45 underline-offset-4 transition-colors duration-150 hover:text-fdn-lime"
          translate="no"
        >
          kick.com/feeden
        </a>
      </div>
    </div>
  </div>
</section>
