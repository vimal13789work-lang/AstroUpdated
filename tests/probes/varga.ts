/** नवांश सीधे अंश से: हर राशि के नौ हिस्से, मेष से लगातार गिनती (ऐप के कोड से अलग लिखा) */
export const calculateVargaCheck = (lon: number): number => Math.floor((((lon % 360) + 360) % 360) / (30 / 9) + 1e-9) % 12;
