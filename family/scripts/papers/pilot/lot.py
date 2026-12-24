# What could a start drawn by lot show, with fifteen people who tick one everyday thing a day (did it go wrong: yes or no)?
# A third of them wait one week, a third two and a third three, and then practise at home for two. The sums use the first three
# weeks, which everybody has: on every day, those who practise beside those who still wait, each measured from their own
# average. How likely it's chance is counted over other ways the lot could have fallen (a randomisation test, as in Bouwmeester
# and Jongerling, 2020). The people here are simulated: this says what the plan could see, and nothing about what practice does.
#
#   python3 scripts/papers/pilot/lot.py        (needs numpy; the protocol, section 7, quotes what it prints)
import numpy as np

PEOPLE, DAYS, HOME = 15, 21, 14
WAIT = np.repeat([7, 14, 21], PEOPLE // 3)                       # days before each one's first practice
RUNS, OTHER = 2000, 400                                          # pilots simulated, and other lots tried for each
rng = np.random.default_rng(2027)


def odds(p):
    return np.log(p / (1 - p))


def difference(own, start):
    """For many lots at once (lots x people): the days that went wrong among those who practise, less those who wait."""
    on = np.arange(DAYS)[None, None, :] >= start[:, :, None]      # lots x people x days
    some, rest = on.sum(1), PEOPLE - on.sum(1)
    both = (some > 0) & (rest > 0)
    a = np.einsum("lpd,pd->ld", on, own) / np.maximum(some, 1)
    b = np.einsum("lpd,pd->ld", ~on, own) / np.maximum(rest, 1)
    weight = np.where(both, some * rest, 0)
    return ((a - b) * weight).sum(1) / weight.sum(1)


def seen(before, after, slowly=False, healing=0.0, spread=0.6):
    """In how many pilots out of a hundred the change shows (5 %, one-sided). `before`, `after`: the share of days that go wrong."""
    hits = 0
    for _ in range(RUNS):
        start = rng.permutation(WAIT)
        since = np.arange(DAYS)[None, :] - start[:, None]
        change = (odds(after) - odds(before)) * (np.clip(since / HOME, 0, 1) if slowly else since >= 0)
        x = odds(before) + rng.normal(0, spread, PEOPLE)[:, None] + change - healing * np.arange(DAYS)[None, :]
        wrong = (rng.random((PEOPLE, DAYS)) < 1 / (1 + np.exp(-x))).astype(float)
        own = wrong - wrong.mean(1, keepdims=True)
        lots = np.array([start, *(rng.permutation(WAIT) for _ in range(OTHER))])
        d = difference(own, lots)
        hits += (d <= d[0] + 1e-12).mean() <= 0.05
    return round(100 * hits / RUNS)


if __name__ == "__main__":
    print("No change, and healing by itself:", seen(0.6, 0.6, healing=0.03), "in 100 (a false alarm)")
    print("From six days in ten to four, at once:", seen(0.6, 0.4), "in 100")
    print("From six days in ten to three, at once:", seen(0.6, 0.3), "in 100")
    print("The same, but slowly over the two weeks:", seen(0.6, 0.3, slowly=True), "in 100")
