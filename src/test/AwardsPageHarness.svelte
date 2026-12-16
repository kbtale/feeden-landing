<script lang="ts">
  import AwardsPage from "../lib/components/AwardsPage.svelte";
  import type { Locale } from "../lib/i18n/translations";
  import type { AwardsBallotResponse } from "../lib/utils/awardsClient";
  import I18nTestHost from "./I18nTestHost.svelte";

  interface Props {
    locale?: Locale;
    initialBallot: AwardsBallotResponse;
    onVoteSuccess?: (categoryTitle: string) => void;
    onVoteError?: (message: string) => void;
  }

  let {
    locale = "es",
    initialBallot,
    onVoteSuccess,
    onVoteError,
  }: Props = $props();
</script>

<I18nTestHost initialLocale={locale}>
  <AwardsPage {initialBallot} {onVoteSuccess} {onVoteError} />
</I18nTestHost>
