import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
    angularCoreRange,
    describeProjectSupport,
    loadCalendar,
    parseMajor,
    supportStatus,
    STATUS
} from '../lib/support.js';

const calendar = loadCalendar();
const byMajor = Object.fromEntries(
    calendar.versions.map((version) => [version.major, version])
);

describe('support calendar', () => {
    it('loads current Angular majors from data', () => {
        assert.deepEqual(
            calendar.versions.map((version) => version.major),
            [22, 21, 20, 19, 18, 17, 16, 15, 14]
        );
        assert.equal(calendar.source, 'https://angular.dev/reference/releases');
    });
});

describe('supportStatus', () => {
    it('marks v22 as Active on 2026-08-19', () => {
        assert.equal(supportStatus(byMajor[22], new Date('2026-08-19')), STATUS.ACTIVE);
    });

    it('marks v21 and v20 as LTS on 2026-08-19', () => {
        assert.equal(supportStatus(byMajor[21], new Date('2026-08-19')), STATUS.LTS);
        assert.equal(supportStatus(byMajor[20], new Date('2026-08-19')), STATUS.LTS);
    });

    it('marks v19 and older as EOL on 2026-08-19', () => {
        assert.equal(supportStatus(byMajor[19], new Date('2026-08-19')), STATUS.EOL);
        assert.equal(supportStatus(byMajor[18], new Date('2026-08-19')), STATUS.EOL);
        assert.equal(supportStatus(byMajor[14], new Date('2026-08-19')), STATUS.EOL);
    });

    it('moves a version from Active to LTS after activeEnds', () => {
        assert.equal(supportStatus(byMajor[22], new Date('2027-06-30')), STATUS.ACTIVE);
        assert.equal(supportStatus(byMajor[22], new Date('2027-07-01')), STATUS.LTS);
    });

    it('moves a version from LTS to EOL after ltsEnds', () => {
        assert.equal(supportStatus(byMajor[20], new Date('2026-11-28')), STATUS.LTS);
        assert.equal(supportStatus(byMajor[20], new Date('2026-11-29')), STATUS.EOL);
    });
});

describe('parseMajor', () => {
    it('reads the major from common npm range prefixes', () => {
        assert.equal(parseMajor('^22.0.0'), 22);
        assert.equal(parseMajor('~21.2.20'), 21);
        assert.equal(parseMajor('20.3.28'), 20);
    });
});

describe('describeProjectSupport', () => {
    const now = new Date('2026-08-19');

    it('uses calendar dates for known majors', () => {
        assert.deepEqual(describeProjectSupport(calendar.versions, 22, now), {
            major: 22,
            status: STATUS.ACTIVE,
            known: true
        });
        assert.deepEqual(describeProjectSupport(calendar.versions, 21, now), {
            major: 21,
            status: STATUS.LTS,
            known: true
        });
        assert.deepEqual(describeProjectSupport(calendar.versions, 18, now), {
            major: 18,
            status: STATUS.EOL,
            known: true
        });
    });

    it('treats majors older than the calendar as EOL', () => {
        assert.deepEqual(describeProjectSupport(calendar.versions, 13, now), {
            major: 13,
            status: STATUS.EOL,
            known: false
        });
    });

    it('leaves newer-than-calendar majors unknown', () => {
        assert.deepEqual(describeProjectSupport(calendar.versions, 23, now), {
            major: 23,
            status: null,
            known: false
        });
    });
});

describe('angularCoreRange', () => {
    it('reads @angular/core from dependencies or devDependencies', () => {
        assert.equal(
            angularCoreRange({ dependencies: { '@angular/core': '^22.0.0' } }),
            '^22.0.0'
        );
        assert.equal(
            angularCoreRange({ devDependencies: { '@angular/core': '~20.1.0' } }),
            '~20.1.0'
        );
        assert.equal(angularCoreRange({ dependencies: {} }), null);
    });
});
