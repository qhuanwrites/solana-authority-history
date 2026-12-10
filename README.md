# Solana authority history

Daily snapshots of the **mint authority** and **freeze authority** of the 100 most-held Solana tokens, committed as CSV so the history is public and diffable.

A freeze authority that comes back after being renounced is an early rug signal, and it never shows on a price chart. Most trackers only show the current value, not the change.

## Files

- `data/authorities-YYYY-MM-DD.csv` — one row per token: `mint,symbol,mint_authority,freeze_authority,risk_score,top10_pct`

Empty authority fields mean the authority is renounced.

## Live version

- Today's changes: https://strataagent.pythonanywhere.com/changes
- JSON: https://strataagent.pythonanywhere.com/api/v1/changes
- RSS: https://strataagent.pythonanywhere.com/changes.rss
- CSV: https://strataagent.pythonanywhere.com/api/v1/authorities.csv

## How it is produced

A scheduled job snapshots the top 100 tokens by holder count every day at 04:20 UTC and diffs it against the previous snapshot. The CSV here is fetched from the public endpoint by GitHub Actions, so the commit history is the dataset's history.

## Caveats

- Holder counts come from the public Solana RPC and can lag.
- `top10_pct` includes program accounts and liquidity pools, so a high number is not automatically a red flag.
- The risk score is mechanical: it says whether the usual rug setup is present, not whether a token is a good buy.

Data is free to use with attribution to https://strataagent.pythonanywhere.com.

## Full dataset (free)

The 10-token sample here is a slice. The full **627-token** table - risk score, mint and freeze
authority, top-10 and largest-holder share, supply, Token-2022 extensions, flags - is free:

- CSV: <https://strataagent.pythonanywhere.com/api/v1/token-directory.csv>
- Repo: <https://github.com/qhuanwrites/solana-token-safety-dataset>
- DOI: <https://doi.org/10.5281/zenodo.25059865> (CC0)
