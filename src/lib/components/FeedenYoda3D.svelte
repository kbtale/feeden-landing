<script lang="ts">
  import type { YouTubeVideoItem } from "../data/feeden";
  import { getI18n } from "../i18n/store.svelte";
  import type { FeedenYodaController } from "../utils/feedenYodaScene";

  interface Props {
    progress: number;
    callouts?: readonly YouTubeVideoItem[];
    activeCode?: string | null;
    showCallouts?: boolean;
    onSelectCallout?: (code: string) => void;
  }

  let {
    progress,
    callouts = [],
    activeCode = null,
    showCallouts = false,
    onSelectCallout,
  }: Props = $props();

  const i18n = getI18n();
  const calloutOpacity = $derived(Math.min(1, Math.max(0, (progress - 0.55) / 0.35)));
  const calloutsInteractive = $derived(calloutOpacity >= 0.45);

  let frameEl = $state<HTMLElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let controller = $state<FeedenYodaController | null>(null);
  let webglAvailable = $state(true);
  let sceneReady = $state(false);

  $effect(() => {
    if (!canvasEl) {
      return;
    }
    const targetCanvas = canvasEl;
    let cancelled = false;
    let instance: FeedenYodaController | null = null;
    sceneReady = false;

    void import("../utils/feedenYodaScene").then(({ mountFeedenYodaScene }) => {
      if (cancelled) {
        return;
      }
      instance = mountFeedenYodaScene(targetCanvas, progress, () => {
        if (!cancelled) {
          sceneReady = true;
        }
      });
      if (!instance) {
        webglAvailable = false;
        sceneReady = true;
        return;
      }
      controller = instance;
      webglAvailable = true;
    });

    return () => {
      cancelled = true;
      instance?.dispose();
      controller = null;
    };
  });

  $effect(() => {
    controller?.setTargetProgress(progress);
  });

  $effect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const onPointerMove = (event: PointerEvent) => {
      if (!controller || !frameEl) {
        return;
      }
      const rect = frameEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      controller.setPointer(nx, ny);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
    };
  });
</script>

<figure
  bind:this={frameEl}
  aria-label={i18n.t.a11y.canvas3dLabel}
  class="relative m-0 aspect-square w-full max-w-[540px] select-none"
>
  {#if webglAvailable}
    <canvas
      bind:this={canvasEl}
      aria-hidden="true"
      class="block h-full w-full transition-opacity duration-500 ease-out {sceneReady
        ? 'opacity-100'
        : 'opacity-0'}"
    ></canvas>

    <div
      aria-hidden={sceneReady}
      class="pointer-events-none absolute inset-0 flex items-center justify-center transition-[opacity,transform] duration-500 ease-out {sceneReady
        ? 'scale-95 opacity-0'
        : 'scale-100 opacity-100'}"
    >
      <div class="relative flex h-44 w-44 items-center justify-center">
        <svg
          viewBox="0 0 180 180"
          class="fdn-loader-orbit absolute inset-0 h-full w-full"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="90"
            cy="90"
            r="76"
            stroke="rgba(250, 252, 249, 0.1)"
            stroke-width="1"
          />
          <circle
            cx="90"
            cy="90"
            r="76"
            stroke="#8BFF2A"
            stroke-width="1.5"
            stroke-dasharray="48 430"
            stroke-linecap="round"
          />
        </svg>

        <img
          src="/logo-fdn.webp"
          alt=""
          width="96"
          height="96"
          fetchpriority="high"
          class="h-24 w-24 object-contain opacity-90"
        />
      </div>
    </div>
  {:else}
    <div class="flex h-full w-full items-center justify-center p-8">
      <img
        src="/logo-fdn.webp"
        alt={i18n.t.hero.logoAlt}
        width="320"
        height="320"
        fetchpriority="high"
        class="h-64 w-64 object-contain transition-transform duration-300"
        style:transform={`rotate(${Math.round(progress * 12)}deg) scale(${0.92 + progress * 0.1})`}
      />
    </div>
  {/if}

  {#if showCallouts && callouts.length > 0}
    <div
      class="pointer-events-none absolute inset-0 hidden stack:block"
      aria-hidden={!calloutsInteractive}
    >
      {#each callouts as item (item.code)}
        {@const isActive = activeCode === item.code}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          tabindex={calloutsInteractive ? 0 : -1}
          aria-label={`${item.tag[i18n.locale]}: ${item.title}`}
          onmouseenter={() => onSelectCallout?.(item.code)}
          onfocus={() => onSelectCallout?.(item.code)}
          class="absolute -translate-x-1/2 -translate-y-1/2 rounded-[4px] border px-2.5 py-1.5 font-mono text-[11px] leading-none tracking-[0.04em] whitespace-nowrap no-underline transition-[opacity,transform,background-color,color,border-color] duration-200 {calloutsInteractive
            ? 'pointer-events-auto cursor-pointer'
            : 'pointer-events-none'} {isActive
            ? 'z-10 scale-105 border-fdn-lime bg-fdn-lime font-medium text-obsidian hover:brightness-110'
            : 'border-off-white/12 bg-surface-900/95 text-off-white/90 hover:border-fdn-lime hover:text-fdn-lime'}"
          style:left={`${item.x}%`}
          style:top={`${item.y}%`}
          style:opacity={calloutOpacity}
        >
          {item.tag[i18n.locale]}
        </a>
      {/each}
    </div>
  {/if}
</figure>
