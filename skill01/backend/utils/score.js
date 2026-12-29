function weightedScore(evalType, score, weight) {
    if (score === null || score === undefined) return 0;
    const w = Number(weight);
    if (evalType === 'yes_no') return Number(score) * w;
    return (Number(score) / 4) * w;
}

function totalPercent(item) {
    const totalWeight = item.reduce((sum, i) => sum + Number(i.weight), 0);
    if (totalWeight === 0) return 0;
    const got = item.reduce((sum, i) => sum + weightedScore(i.eval_type, i.score, i.weight), 0);
    return Math.round((got / totalWeight) * 10000) / 100;
}

function progressPercent(done, total) {
    if (!total) return 0;
    return Math.round((done / total) * 100);
}

export { weightedScore, totalPercent, progressPercent };