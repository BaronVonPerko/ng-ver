import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

export const STATUS = {
    ACTIVE: 'Active',
    LTS: 'LTS',
    EOL: 'EOL'
};

const calendarPath = join(dirname(fileURLToPath(import.meta.url)), '../data/versions.json');

export function loadCalendar(path = calendarPath) {
    return JSON.parse(readFileSync(path, 'utf8'));
}

export function toIsoDate(date) {
    return date.toISOString().slice(0, 10);
}

export function supportStatus(version, now = new Date()) {
    const today = toIsoDate(now);

    if (today <= version.activeEnds) {
        return STATUS.ACTIVE;
    }

    if (today <= version.ltsEnds) {
        return STATUS.LTS;
    }

    return STATUS.EOL;
}

export function findVersion(versions, major) {
    return versions.find((version) => version.major === Number(major));
}

export function parseMajor(versionRange) {
    const match = String(versionRange).match(/(\d+)/);
    return match ? Number(match[1]) : null;
}

export function angularCoreRange(packageJson) {
    return packageJson?.dependencies?.['@angular/core']
        ?? packageJson?.devDependencies?.['@angular/core']
        ?? null;
}

export function describeProjectSupport(versions, major, now = new Date()) {
    const version = findVersion(versions, major);

    if (version) {
        return {
            major,
            status: supportStatus(version, now),
            known: true
        };
    }

    const majors = versions.map((entry) => entry.major);
    const oldest = Math.min(...majors);

    if (Number(major) < oldest) {
        return {
            major,
            status: STATUS.EOL,
            known: false
        };
    }

    return {
        major,
        status: null,
        known: false
    };
}
