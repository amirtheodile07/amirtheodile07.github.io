# When correlations jump

[Run the interactive experiment](https://amirtheodile07.github.io/quant/) · [Model](model.js) · [Numerical tests](test.cjs)

How much accuracy do you give up for a faster response to a change in correlation?
This controlled simulation compares a rolling estimate with a known data-generating process. All data are synthetic.

## Reproduce the comparison

Open `index.html` in your browser with both JavaScript files alongside it. No installation or API key is needed. To run the numerical checks and print the entire table, use Node.js from this folder.

```sh
node test.cjs
```

Start on day 138, switch between 10 and 90 days, then play the same paths through the change. The matrix shows pairwise return correlations. The surface shows the mean estimate as a function of time and window length. It starts on day 90 so each window is complete. **Export CSV** saves the full selected run including the eight price paths. Day zero has initial prices only. Estimates remain empty until a complete window is available.

## Experiment

Eight geometric Brownian motions start at 100. For day t and asset i, daily log returns follow

$$r_{i,t} = (\\mu-\\sigma^2/2)/252 + \\frac{\\sigma}{\\sqrt{252}}\\left(\\sqrt{\\rho_t}F_t + \\sqrt{1-\\rho_t}\\epsilon_{i,t}\\right).$$

Annual drift is 5% and volatility is 20%. The factor and idiosyncratic innovations are mutually independent standard normals across sources and days, generated with Mulberry32 and Box–Muller. The shared factor gives each distinct pair the same population correlation. This parameter jumps from 0.15 to 0.80 on day 127.

For each day, compute Pearson correlations on the trailing daily log returns including that day, then average the 28 unique pairs. Each window uses the same paths. The target is the current regime's instantaneous correlation, even when the window straddles both regimes.

## Results

Root mean squared error, pooled over seeds 1–100 and all days in each column. The visualization starts at seed 42. Switching the displayed seed leaves the benchmark unchanged.

| Window | Days 90–126 | Days 127–146 | Days 90–252 |
|---:|---:|---:|---:|
| 10 | 0.108 | 0.286 | 0.137 |
| 20 | 0.075 | 0.385 | 0.148 |
| 40 | 0.052 | 0.501 | 0.192 |
| 60 | 0.043 | 0.545 | 0.231 |
| 90 | 0.036 | 0.578 | 0.281 |

Before the change the 90-day window reduces noise. Immediately after the change it still contains many low-correlation observations, so the shorter window adapts faster. The evaluation interval and the size and frequency of changes affect the ranking.

The pairs share assets and rolling windows overlap. The errors are dependent. This example omits heavy tails, changing volatilities, sector structure, and trading costs. It tests estimation under one imposed shift, with no claims about predictive performance or profitability.

Implementation and documentation developed with AI assistance.
