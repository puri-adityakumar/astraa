interface PasswordOptions {
    uppercase: boolean
    lowercase: boolean
    numbers: boolean
    symbols: boolean
}

export type PasswordResult =
    | { success: true; password: string }
    | { success: false; error: string; reason?: "wordlist-load-failed" };

export const MAX_MEMORABLE_WORDS = 15;

const CHAR_SETS = {
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lowercase: "abcdefghijklmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?"
}

function getSecureRandomInt(max: number): number {
    if (max <= 0) throw new Error("Max must be positive");
    if (max === 1) return 0;
    
    const array = new Uint32Array(1);
    let randomValue: number;
    const limit = Math.floor(0x100000000 / max) * max;

    do {
        crypto.getRandomValues(array);
        randomValue = array[0]!;
    } while (randomValue >= limit);

    return randomValue % max;
}

function secureShuffle(array: string[]): string[] {
    for (let i = array.length - 1; i > 0; i--) {
        const j = getSecureRandomInt(i + 1);
        [array[i], array[j]] = [array[j]!, array[i]!];
    }
    return array;
}

export function generatePassword(length: number, options: PasswordOptions): PasswordResult {
    let allowedChars = "";
    const guaranteedChars: string[] = [];

    if (options.uppercase) {
        allowedChars += CHAR_SETS.uppercase;
        guaranteedChars.push(CHAR_SETS.uppercase[getSecureRandomInt(CHAR_SETS.uppercase.length)]!);
    }
    if (options.lowercase) {
        allowedChars += CHAR_SETS.lowercase;
        guaranteedChars.push(CHAR_SETS.lowercase[getSecureRandomInt(CHAR_SETS.lowercase.length)]!);
    }
    if (options.numbers) {
        allowedChars += CHAR_SETS.numbers;
        guaranteedChars.push(CHAR_SETS.numbers[getSecureRandomInt(CHAR_SETS.numbers.length)]!);
    }
    if (options.symbols) {
        allowedChars += CHAR_SETS.symbols;
        guaranteedChars.push(CHAR_SETS.symbols[getSecureRandomInt(CHAR_SETS.symbols.length)]!);
    }

    if (allowedChars.length === 0) {
        return { success: false, error: "Please select at least one character type" };
    }

    if (length < guaranteedChars.length) {
        return { 
            success: false, 
            error: `Password length ${length} is too short for ${guaranteedChars.length} required character types.` 
        };
    }

    let passwordArray = [...guaranteedChars];
    while (passwordArray.length < length) {
        const idx = getSecureRandomInt(allowedChars.length);
        passwordArray.push(allowedChars[idx]!);
    }

    passwordArray = secureShuffle(passwordArray);

    return {
        success: true,
        password: passwordArray.join(""),
    };
}

/**
 * Memorable passphrases come from niceware's 65,536-word list, which is ~750 KB
 * of JavaScript. It is imported on demand so that list ships in its own chunk
 * and never in a route's initial payload; the first memorable password of a
 * session pays one chunk fetch, later ones reuse the loaded module.
 */
export async function generateMemorablePassword(
    count: number,
    capitalize: boolean,
): Promise<PasswordResult> {
    const safeCount = Math.max(2, Math.min(count, MAX_MEMORABLE_WORDS));

    let niceware: typeof import("niceware").default;
    try {
        ({ default: niceware } = await import("niceware"));
    } catch {
        return {
            success: false,
            error: "Couldn't load the word list.",
            reason: "wordlist-load-failed",
        };
    }

    try {
        const bytes = crypto.getRandomValues(new Uint8Array(safeCount * 2));
        const words = niceware.bytesToPassphrase(bytes);

        const formattedWords = words.map((word: string) => {
            return capitalize ? word.charAt(0).toUpperCase() + word.slice(1) : word;
        })

        return {
            success: true,
            password: formattedWords.join("-")
        }
    } catch {
        return {
            success: false,
            error: "Failed to generate memorable password"
        };
    }
}

export function generatePin(length: number): PasswordResult {
    const numbers = CHAR_SETS.numbers;
    let pin = "";
    for (let i = 0; i < length; i++) {
        const idx = getSecureRandomInt(numbers.length);
        pin += numbers[idx];
    }

    return {
        success: true,
        password: pin
    }
}
