"""Rebuild the portfolio's historical experiments and synthetic spectra."""
import csv
import hashlib
import itertools
import json
from pathlib import Path

import matplotlib
import numpy as np

TICKERS = 'IBM AAPL MSFT XRX AMZN GOOGL ADBE'.split()
DIGEST = 'ef6f3bf1a64d5c6c5de702ef154c3fae78fe9df83882ab6bb9c6638bec3cdf47'


def load_returns():
    source = Path(matplotlib.get_data_path()) / 'sample_data/Stocks.csv'
    if hashlib.sha256(source.read_bytes()).hexdigest() != DIGEST:
        raise ValueError('Different dataset. Use the pinned Matplotlib version.')
    with source.open() as f:
        next(f)  # source attribution
        rows = [row for row in csv.DictReader(f)
                if '2004-12' <= row['Date'] < '2022'
                and row['Date'].endswith('-01') and row['IBM']]
    dates = np.array([row['Date'][:7] for row in rows], dtype='datetime64[M]')
    assert np.array_equal(dates, np.arange('2004-12', '2022-01', dtype='datetime64[M]'))
    prices = np.array([[row[k] for k in TICKERS] for row in rows], dtype=float)
    assert np.all(prices > 0)
    return np.diff(np.log(prices), axis=0)


def intervals(distance):
    """H0 and H1 for the full Rips filtration. Reduce boundaries over F2."""
    simplices = []
    for size in (1, 2, 3):
        for s in itertools.combinations(range(len(distance)), size):
            birth = max((distance[i, j] for i, j in itertools.combinations(s, 2)), default=0)
            simplices.append((float(birth), size, s))
    simplices.sort()  # faces before cofaces when filtration values tie
    index = {s: i for i, (_, _, s) in enumerate(simplices)}
    reduced = {}
    bars = []
    for death, size, s in simplices:
        if size == 1:
            continue
        column = {index[f] for f in itertools.combinations(s, size - 1)}
        while column and max(column) in reduced:
            column ^= reduced[max(column)]
        if column:
            pivot = max(column)
            reduced[pivot] = column
            birth = simplices[pivot][0]
            if death > birth:
                bars.append([size-2, birth, death])
    return bars  # omit zero-length bars and one essential component


def forecasts(train):
    sample = np.cov(train.T)
    scale = np.sqrt(np.diag(sample))
    corr = sample / np.outer(scale, scale)
    values, vectors = np.linalg.eigh(corr)
    edge = (1 + np.sqrt(len(scale)/(len(train)-1)))**2
    bulk = values <= edge
    if bulk.any():
        values[bulk] = values[bulk].mean()
    clean = (vectors * values) @ vectors.T
    adjust = scale / np.sqrt(np.diag(clean))
    return [sample, (sample + np.diag(np.diag(sample)))/2, clean * np.outer(adjust, adjust)]


def walk_forward(returns):
    records = []
    for year in range(2012, 2022):
        start = 12*(year-2005)
        train = returns[start-60:start]
        predicted = forecasts(train)
        test = returns[start:start+12]
        target = np.cov(test.T)
        losses = [np.linalg.norm(p-target)/np.linalg.norm(target) for p in predicted]
        records.append([year, *losses])
    return np.array(records)


def topology(returns):
    windows = []
    for end in range(24, len(returns)+1):
        rho = np.corrcoef(returns[end-24:end].T)
        dist = np.sqrt(np.maximum(0, 2*(1-rho)))
        np.fill_diagonal(dist, 0)
        bars = intervals(dist)
        date = f'{2005+(end-1)//12}-{1+(end-1)%12:02d}'
        windows.append([date, np.round(dist[np.triu_indices(7, 1)], 6).tolist(),
                        [[k, round(a, 6), round(b, 6)] for k, a, b in bars]])
    return windows


def spectra():
    # Unit variance, 60 assets, 241 observations. Centering removes one degree of freedom.
    output = []
    for seed in range(12):
        rng = np.random.default_rng(seed)
        noise = rng.standard_normal((241, 60))
        factor = rng.standard_normal((241, 1))
        row = []
        for rho in (0, .05, .2):
            x = np.sqrt(rho)*factor + np.sqrt(1-rho)*noise
            row.append(np.linalg.eigvalsh(np.cov(x.T)).round(6).tolist())
        output.append(row)
    return output


def checks(r):
    square = np.array([[0,0],[0,1],[1,1],[1,0]])
    d = np.linalg.norm(square[:,None]-square[None,:], axis=-1)
    assert intervals(d) == [[0,0,1]]*3 + [[1,1,np.sqrt(2)]]
    assert not any(k for k, a, b in intervals(np.ones((4,4))-np.eye(4)))
    for p in forecasts(r[:60]):
        assert np.allclose(p,p.T) and np.linalg.eigvalsh(p).min() >= -1e-12
        assert np.allclose(np.diag(p),r[:60].var(axis=0,ddof=1))
    changed = r.copy()
    changed[-12:] *= 2
    assert np.allclose(walk_forward(r)[:-1],walk_forward(changed)[:-1])
    assert r.shape == (204,7)


if __name__ == '__main__':
    r = load_returns()
    checks(r)
    scores = walk_forward(r)
    print(scores.round(4), scores[:,1:].mean(axis=0))
    bars = topology(r)
    print('Windows with loops:',sum(any(k for k,a,b in row[2]) for row in bars))
    result = dict(tickers=TICKERS, scores=scores.round(8).tolist(), topology=bars, spectra=spectra())
    Path(__file__).with_name('results.js').write_text(
        'const results = ' + json.dumps(result, separators=(',',':')) + ';\n')
