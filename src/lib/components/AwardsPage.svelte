<script lang="ts">
  import { getI18n } from "../i18n/store.svelte";
  import {
    fetchAwardsBallot,
    logoutKick,
    submitAwardVote,
    type AwardsBallotResponse,
    type AwardsCategory,
  } from "../utils/awardsClient";
  import SocialIcons from "./SocialIcons.svelte";

  interface Props {
    initialBallot?: AwardsBallotResponse | null;
    onNavigateHome?: () => void;
    onVoteSuccess?: (categoryTitle: string) => void;
    onVoteError?: (message: string) => void;
  }

  let {
    initialBallot = null,
    onNavigateHome,
    onVoteSuccess,
    onVoteError,
  }: Props = $props();

  const i18n = getI18n();

  let ballot = $state<AwardsBallotResponse | null>(null);
  let loading = $state(false);
  let loadError = $state(false);
  let selectedByCategory = $state<Record<string, string>>({});
  let submittingCategory = $state<string | null>(null);
  let categoryErrorById = $state<Record<string, string>>({});
  let loggingOut = $state(false);
  let authErrorCode = $state<string | null>(null);

  $effect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const code = params.get("authError");
    if (code) {
      authErrorCode = code;
      params.delete("authError");
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
      window.history.replaceState({}, "", nextUrl);
    }
  });

  async function refreshBallot() {
    loading = true;
    loadError = false;
    try {
      ballot = await fetchAwardsBallot();
    } catch {
      loadError = true;
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    if (initialBallot !== null) {
      ballot = initialBallot;
      loading = false;
      loadError = false;
    } else {
      void refreshBallot();
    }
  });

  const authErrorMessage = $derived.by(() => {
    if (!authErrorCode) {
      return null;
    }
    const errs = i18n.t.awards.authErrors;
    if (authErrorCode === "cancelled") {
      return errs.cancelled;
    }
    if (authErrorCode === "invalid_state") {
      return errs.invalid_state;
    }
    if (authErrorCode === "config") {
      return errs.config;
    }
    return errs.generic;
  });

  function categoryTitle(cat: AwardsCategory): string {
    return i18n.locale === "es" ? cat.titleEs : cat.titleEn;
  }

  function categoryDescription(cat: AwardsCategory): string {
    return i18n.locale === "es" ? cat.descriptionEs : cat.descriptionEn;
  }

  function formattedCount(count: number): string {
    return new Intl.NumberFormat(i18n.locale === "es" ? "es-AR" : "en-US").format(count);
  }

  function isIpLocked(categoryId: string): boolean {
    return Boolean(ballot?.ipLockedCategories.includes(categoryId));
  }

  function getMyVote(categoryId: string): string | null {
    return ballot?.myVotes[categoryId] ?? null;
  }

  const votedCount = $derived.by(() => {
    if (!ballot) {
      return 0;
    }
    return ballot.categories.filter((cat) => Boolean(ballot?.myVotes[cat.id])).length;
  });

  function handleSelectCandidate(categoryId: string, candidateId: string) {
    if (!ballot?.votingOpen || !ballot?.user) {
      return;
    }
    if (getMyVote(categoryId) || isIpLocked(categoryId)) {
      return;
    }
    selectedByCategory = {
      ...selectedByCategory,
      [categoryId]: candidateId,
    };
    if (categoryErrorById[categoryId]) {
      const nextErrors = { ...categoryErrorById };
      delete nextErrors[categoryId];
      categoryErrorById = nextErrors;
    }
  }

  function clearSelection(categoryId: string) {
    const next = { ...selectedByCategory };
    delete next[categoryId];
    selectedByCategory = next;
  }

  async function handleConfirmVote(cat: AwardsCategory) {
    const candidateId = selectedByCategory[cat.id];
    if (!ballot || !candidateId || submittingCategory) {
      return;
    }
    submittingCategory = cat.id;
    try {
      const { status, data } = await submitAwardVote(cat.id, candidateId);
      if (data.totalVoters !== undefined || data.myVotes || data.ipLockedCategories) {
        ballot = {
          ...ballot,
          totalVoters: data.totalVoters ?? ballot.totalVoters,
          categoryVoteCounts: data.categoryVoteCounts ?? ballot.categoryVoteCounts,
          myVotes: data.myVotes ?? ballot.myVotes,
          ipLockedCategories: data.ipLockedCategories ?? ballot.ipLockedCategories,
        };
      }

      if (status >= 200 && status < 300 && data.ok) {
        clearSelection(cat.id);
        onVoteSuccess?.(categoryTitle(cat));
        return;
      }

      let message = i18n.t.awards.voteErrorGeneric;
      if (data.error === "already_voted_account") {
        message = i18n.t.awards.voteErrorAccount;
      } else if (data.error === "already_voted_ip") {
        message = i18n.t.awards.voteErrorIp;
      }
      categoryErrorById = {
        ...categoryErrorById,
        [cat.id]: message,
      };
      clearSelection(cat.id);
      onVoteError?.(message);
    } catch {
      const message = i18n.t.awards.voteErrorGeneric;
      categoryErrorById = {
        ...categoryErrorById,
        [cat.id]: message,
      };
      onVoteError?.(message);
    } finally {
      submittingCategory = null;
    }
  }

  async function handleLogout() {
    if (loggingOut) {
      return;
    }
    loggingOut = true;
    try {
      await logoutKick();
      selectedByCategory = {};
      await refreshBallot();
    } finally {
      loggingOut = false;
    }
  }

  function handleBackHome(event: MouseEvent) {
    if (onNavigateHome && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      onNavigateHome();
    }
  }
</script>

<section class="pt-[calc(var(--nav-height)+40px)] pb-12 stack:pt-[calc(var(--nav-height)+64px)] stack:pb-16">
  <div class="fdn-container">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="fdn-eyebrow text-fdn-lime">{i18n.t.awards.eyebrow}</p>
      <a
        href="/"
        onclick={handleBackHome}
        class="inline-flex min-h-9 items-center gap-1.5 font-mono text-xs text-muted-ink no-underline transition-colors duration-150 hover:text-fdn-lime"
      >
        <span>← {i18n.t.awards.backHome}</span>
      </a>
    </div>

    {#if loading && !ballot}
      <div class="mt-8 border border-rule-strong bg-surface-800 px-6 py-14 text-center">
        <p class="font-mono text-sm text-body-ink">{i18n.t.awards.loading}</p>
      </div>
    {:else if loadError && !ballot}
      <div class="mt-8 border border-rule-strong bg-surface-800 px-6 py-12">
        <p class="font-display text-2xl font-bold text-off-white">{i18n.t.awards.loadError}</p>
        <button
          type="button"
          onclick={() => refreshBallot()}
          class="fdn-btn-primary mt-5"
        >
          {i18n.t.awards.retry}
        </button>
      </div>
    {:else if ballot}
      {@const pageTitle = i18n.locale === "es" ? ballot.titleEs : ballot.titleEn}
      {@const pageSubtitle = i18n.locale === "es" ? ballot.subtitleEs : ballot.subtitleEn}

      <div class="mt-4 flex flex-col gap-8 stack:flex-row stack:items-center stack:justify-between">
        <div class="max-w-[660px]">
          <h1 class="font-display text-[clamp(42px,5.6vw,78px)] leading-[1.02] font-bold tracking-[-0.025em] text-off-white">
            {pageTitle}
          </h1>
          <p class="mt-4 max-w-[54ch] text-base leading-[1.48] text-body-ink">
            {pageSubtitle}
          </p>
        </div>

        <div class="w-full shrink-0 border border-rule-strong bg-surface-800 p-5 stack:w-[340px]">
          <div class="flex items-baseline justify-between gap-3 border-b border-rule-strong pb-4">
            <div>
              <p class="fdn-tabular font-display text-[36px] leading-none font-bold text-fdn-lime">
                {formattedCount(ballot.totalVoters)}
              </p>
              <p class="mt-1.5 font-mono text-xs text-body-ink">
                {ballot.totalVoters === 1
                  ? i18n.t.awards.totalVotersSingular
                  : i18n.t.awards.totalVotersPlural}
              </p>
            </div>
            <SocialIcons name="trophy" size={22} class="text-fdn-lime" />
          </div>

          <p class="mt-3 text-xs leading-relaxed text-muted-ink">
            {i18n.t.awards.hiddenResultsNote}
          </p>

          <div class="mt-4 border-t border-rule-strong pt-4">
            {#if ballot.user}
              <div class="flex items-center justify-between gap-3">
                <div class="flex min-w-0 items-center gap-2.5">
                  {#if ballot.user.avatar}
                    <img
                      src={ballot.user.avatar}
                      alt={ballot.user.username}
                      width="32"
                      height="32"
                      class="h-8 w-8 shrink-0 rounded-full border border-rule-strong object-cover"
                    />
                  {:else}
                    <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-fdn-lime/40 bg-fdn-deep text-fdn-lime">
                      <SocialIcons name="kick" size={14} />
                    </div>
                  {/if}
                  <div class="min-w-0">
                    <p class="truncate font-mono text-[11px] text-muted-ink">
                      {i18n.t.awards.signedInAs}
                    </p>
                    <p class="truncate font-mono text-sm font-semibold text-off-white" translate="no">
                      {ballot.user.username}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onclick={handleLogout}
                  disabled={loggingOut}
                  class="min-h-9 shrink-0 cursor-pointer rounded-[4px] border border-rule-strong px-2.5 font-mono text-xs text-body-ink transition-colors duration-150 hover:border-fdn-lime hover:text-fdn-lime disabled:opacity-50"
                >
                  {i18n.t.awards.logout}
                </button>
              </div>
              <p class="fdn-tabular mt-3 font-mono text-xs text-fdn-lime">
                {votedCount} / {ballot.categories.length} {i18n.t.awards.votedProgress}
              </p>
            {:else}
              <p class="text-xs leading-relaxed text-body-ink">
                {i18n.t.awards.authNeededHint}
              </p>
              <a
                href="/api/auth/kick/login"
                class="fdn-btn-primary mt-3 w-full"
              >
                <SocialIcons name="kick" size={15} />
                <span>{i18n.t.awards.signInWithKick}</span>
              </a>
            {/if}
          </div>
        </div>
      </div>

      {#if authErrorMessage}
        <div
          role="alert"
          class="mt-6 border border-fdn-lime/50 bg-surface-700 px-5 py-3.5 font-mono text-xs text-off-white"
        >
          <span class="font-semibold text-fdn-lime">{i18n.t.awards.authErrorPrefix}</span>
          {" "}
          <span>{authErrorMessage}</span>
        </div>
      {/if}

      {#if !ballot.votingOpen}
        <div class="mt-6 border border-rule-strong bg-surface-700 px-5 py-5">
          <p class="font-display text-xl font-bold text-off-white">
            {i18n.t.awards.votingClosedTitle}
          </p>
          <p class="mt-1 text-sm text-body-ink">
            {i18n.t.awards.votingClosedBody}
          </p>
        </div>
      {/if}
    {/if}
  </div>
</section>

{#if ballot}
  {#if ballot.categories.length === 0}
    <section class="fdn-hairline-top py-14">
      <div class="fdn-rail-frame border border-rule-strong bg-surface-800 px-6 py-12 text-center">
        <h2 class="font-display text-2xl font-bold text-off-white">
          {i18n.t.awards.emptyTitle}
        </h2>
        <p class="mt-2 text-sm text-body-ink">
          {i18n.t.awards.emptyBody}
        </p>
      </div>
    </section>
  {:else}
    <div class="fdn-hairline-top">
      <div class="fdn-rail-frame">
        <nav
          aria-label={i18n.t.awards.categoryNavLabel}
          class="fdn-no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-rule-strong px-5 py-4 stack:px-11"
        >
          {#each ballot.categories as cat (cat.id)}
            {@const votedId = getMyVote(cat.id)}
            {@const locked = isIpLocked(cat.id)}
            <a
              href={`#cat-${cat.id}`}
              class="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-mono text-xs no-underline transition-colors duration-150 {votedId
                ? 'border-fdn-lime/45 bg-fdn-lime/12 text-fdn-lime'
                : locked
                  ? 'border-rule-strong bg-surface-800 text-muted-ink'
                  : 'border-rule-strong text-body-ink hover:border-fdn-lime hover:text-off-white'}"
            >
              {#if votedId}
                <SocialIcons name="check" size={12} />
              {:else if locked}
                <SocialIcons name="lock" size={12} />
              {/if}
              <span>{categoryTitle(cat)}</span>
            </a>
          {/each}
        </nav>
      </div>
    </div>

    <div class="divide-y divide-rule-strong border-b border-rule-strong">
      {#each ballot.categories as cat, catIdx (cat.id)}
        {@const myVoteId = getMyVote(cat.id)}
        {@const ipLocked = isIpLocked(cat.id)}
        {@const categoryLocked = !ballot.votingOpen || Boolean(myVoteId) || ipLocked}
        {@const selectedId = selectedByCategory[cat.id] ?? null}
        {@const catVotes = ballot.categoryVoteCounts[cat.id] ?? 0}
        {@const catError = categoryErrorById[cat.id]}

        <section id={`cat-${cat.id}`} class="fdn-rail-frame py-12 stack:py-16">
          <div class="px-5 stack:px-11">
            <div class="flex flex-col gap-4 stack:flex-row stack:items-end stack:justify-between">
              <div class="min-w-0">
                <p class="font-mono text-xs tracking-[0.06em] text-muted-ink uppercase">
                  {String(catIdx + 1).padStart(2, "0")} ·{" "}
                  <span class="fdn-tabular text-body-ink">
                    {formattedCount(catVotes)}{" "}
                    {catVotes === 1
                      ? i18n.t.awards.categoryVotesSingular
                      : i18n.t.awards.categoryVotesPlural}
                  </span>
                </p>
                <h2 class="mt-2 font-display text-[clamp(28px,3vw,42px)] leading-[1.08] font-bold tracking-[-0.02em] text-off-white">
                  {categoryTitle(cat)}
                </h2>
                {#if categoryDescription(cat)}
                  <p class="mt-2.5 max-w-[54ch] text-[15px] leading-[1.45] text-body-ink">
                    {categoryDescription(cat)}
                  </p>
                {/if}
              </div>

              <div class="shrink-0">
                {#if myVoteId}
                  <span class="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-fdn-lime/45 bg-fdn-lime/12 px-3.5 font-mono text-xs font-medium text-fdn-lime">
                    <SocialIcons name="check" size={13} />
                    <span>{i18n.t.awards.statusVoted}</span>
                  </span>
                {:else if ipLocked}
                  <span class="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-rule-strong bg-surface-700 px-3.5 font-mono text-xs text-muted-ink">
                    <SocialIcons name="lock" size={13} />
                    <span>{i18n.t.awards.statusIpLocked}</span>
                  </span>
                {:else if !ballot.votingOpen}
                  <span class="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-rule-strong bg-surface-700 px-3.5 font-mono text-xs text-muted-ink">
                    <span>{i18n.t.awards.statusClosed}</span>
                  </span>
                {:else}
                  <span class="inline-flex min-h-8 items-center rounded-full border border-fdn-emerald/45 bg-fdn-deep px-3.5 font-mono text-xs text-fdn-mint">
                    {i18n.t.awards.statusOpen}
                  </span>
                {/if}
              </div>
            </div>

            {#if myVoteId}
              <p class="mt-4 border-l-2 border-fdn-lime bg-surface-800 px-4 py-2.5 font-mono text-xs text-body-ink">
                {i18n.t.awards.votedNotice}
              </p>
            {:else if ipLocked}
              <p class="mt-4 border-l-2 border-muted-ink bg-surface-800 px-4 py-2.5 font-mono text-xs text-body-ink">
                {i18n.t.awards.ipLockedNotice}
              </p>
            {/if}

            {#if catError}
              <p
                role="alert"
                class="mt-4 border border-fdn-lime/50 bg-surface-700 px-4 py-2.5 font-mono text-xs text-fdn-lime"
              >
                {catError}
              </p>
            {/if}

            <div class="mt-7 grid grid-cols-1 gap-4 panel:grid-cols-2 stack:grid-cols-3">
              {#each cat.candidates as candidate (candidate.id)}
                {@const isMyVote = myVoteId === candidate.id}
                {@const isSelected = !categoryLocked && selectedId === candidate.id}
                {@const candidateSub =
                  i18n.locale === "es" ? candidate.subtitleEs : candidate.subtitleEn}

                <div
                  class="flex min-w-0 flex-col justify-between border p-5 transition-colors duration-150 {isMyVote || isSelected
                    ? 'border-fdn-lime bg-surface-700'
                    : 'border-rule-strong bg-surface-800'}"
                >
                  <div>
                    {#if candidate.imageUrl}
                      <div class="mb-4 aspect-video w-full overflow-hidden border border-rule-strong bg-surface-900">
                        <img
                          src={candidate.imageUrl}
                          alt={candidate.name}
                          loading="lazy"
                          class="h-full w-full object-cover"
                        />
                      </div>
                    {/if}

                    <div class="flex items-start justify-between gap-2">
                      <h3 class="font-display text-[21px] leading-[1.15] font-bold tracking-[-0.01em] text-off-white">
                        {candidate.name}
                      </h3>
                      {#if isMyVote}
                        <span class="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-fdn-lime px-2 py-0.5 font-mono text-[11px] font-semibold text-obsidian">
                          <SocialIcons name="check" size={11} />
                          <span>{i18n.t.awards.yourVoteBadge}</span>
                        </span>
                      {/if}
                    </div>

                    {#if candidateSub}
                      <p class="mt-2 text-[14px] leading-[1.45] text-body-ink">
                        {candidateSub}
                      </p>
                    {/if}
                  </div>

                  <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rule-strong pt-4">
                    {#if candidate.linkUrl}
                      <a
                        href={candidate.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex min-h-9 items-center gap-1 font-mono text-xs text-muted-ink no-underline transition-colors duration-150 hover:text-fdn-lime"
                      >
                        <span>{i18n.t.awards.viewCandidateLink}</span>
                        <SocialIcons name="arrow-up-right" size={12} />
                      </a>
                    {:else}
                      <span></span>
                    {/if}

                    {#if !categoryLocked}
                      {#if ballot.user}
                        <button
                          type="button"
                          onclick={() => handleSelectCandidate(cat.id, candidate.id)}
                          aria-pressed={isSelected}
                          class="min-h-10 cursor-pointer rounded-[4px] border px-4 font-mono text-xs font-medium transition-colors duration-150 {isSelected
                            ? 'border-fdn-lime bg-fdn-lime text-obsidian'
                            : 'border-rule-strong bg-obsidian text-off-white hover:border-fdn-lime hover:text-fdn-lime'}"
                        >
                          {isSelected
                            ? i18n.t.awards.selectedCandidate
                            : i18n.t.awards.selectCandidate}
                        </button>
                      {:else}
                        <a
                          href="/api/auth/kick/login"
                          class="inline-flex min-h-10 items-center gap-1.5 rounded-[4px] border border-rule-strong bg-obsidian px-3.5 font-mono text-xs font-medium text-fdn-lime no-underline transition-colors duration-150 hover:border-fdn-lime"
                        >
                          <SocialIcons name="kick" size={12} />
                          <span>{i18n.t.awards.signInWithKick}</span>
                        </a>
                      {/if}
                    {/if}
                  </div>
                </div>
              {/each}
            </div>

            {#if !categoryLocked && ballot.user && selectedId}
              {@const pickedCandidate = cat.candidates.find((c) => c.id === selectedId)}
              <div class="mt-6 flex flex-col gap-4 border border-fdn-lime/60 bg-surface-700 p-5 stack:flex-row stack:items-center stack:justify-between">
                <div class="min-w-0">
                  <p class="font-display text-lg font-bold text-off-white">
                    {pickedCandidate?.name}
                  </p>
                  <p class="mt-1 font-mono text-xs text-body-ink">
                    {i18n.t.awards.immutableWarning}
                  </p>
                </div>

                <div class="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onclick={() => clearSelection(cat.id)}
                    disabled={submittingCategory === cat.id}
                    class="fdn-btn-outline min-h-10 text-xs disabled:opacity-50"
                  >
                    {i18n.t.awards.cancelSelection}
                  </button>
                  <button
                    type="button"
                    onclick={() => handleConfirmVote(cat)}
                    disabled={submittingCategory === cat.id}
                    class="fdn-btn-primary min-h-10 text-xs disabled:opacity-60"
                  >
                    <SocialIcons name="check" size={14} />
                    <span>
                      {submittingCategory === cat.id
                        ? i18n.t.awards.submittingVote
                        : i18n.t.awards.confirmVote}
                    </span>
                  </button>
                </div>
              </div>
            {/if}
          </div>
        </section>
      {/each}
    </div>
  {/if}
{/if}
