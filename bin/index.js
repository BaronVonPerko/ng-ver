#!/usr/bin/env node

import chalk from "chalk";
import boxen from "boxen";
import {table} from "table";
import fs from 'fs';
import {
    angularCoreRange,
    describeProjectSupport,
    loadCalendar,
    parseMajor,
    supportStatus,
    STATUS
} from '../lib/support.js';

const calendar = loadCalendar();

const config = {
    columns: {
        1: {width: 20, alignment: 'center'}
    }
}

function colorStatus(status) {
    if (status === STATUS.ACTIVE) {
        return chalk.green(status);
    }
    if (status === STATUS.LTS) {
        return chalk.yellow(status);
    }
    return chalk.red(status);
}

function tableRows(now = new Date()) {
    return [
        ['Version', 'Status', 'Released', 'Active Ends', 'LTS Ends'],
        ...calendar.versions.map((version) => [
            version.range,
            colorStatus(supportStatus(version, now)),
            version.released,
            version.activeEnds,
            version.ltsEnds
        ])
    ];
}

function printData() {
    console.log(
        table(tableRows(), config)
    );
}

function printWelcomeBanner() {
    console.log(
        boxen(
            chalk.red('Angular Version EOL Checker'),
            {padding: 1, margin: 1, borderStyle: 'round', borderColor: 'red'}
        )
    );
}

function printNoProject() {
    console.log(chalk.bgRed('No project detected.'));
}

function printNotAngularProject() {
    console.log(chalk.bgRed('This is not an Angular project.'));
}

function printProjectStatus(major) {
    const result = describeProjectSupport(calendar.versions, major);

    if (result.status === STATUS.ACTIVE) {
        console.log(
            chalk.white('This project is using',
                chalk.inverse(`Angular version ${major}`),
                'which is currently',
                'in ' + chalk.green('ACTIVE') + ' support.'
            )
        );
        return;
    }

    if (result.status === STATUS.LTS) {
        console.log(
            chalk.white('This project is using',
                chalk.inverse(`Angular version ${major}`),
                'which is currently',
                'in ' + chalk.yellow('LTS') + ' support.'
            )
        );
        return;
    }

    if (result.status === STATUS.EOL) {
        console.log(
            chalk.white('This project is using',
                chalk.inverse(`Angular version ${major}`),
                'which is currently',
                chalk.red('EOL') + '.'
            )
        );
        return;
    }

    console.log(
        chalk.white('This project is using',
            chalk.inverse(`Angular version ${major}`),
            'which is not in the bundled support calendar.'
        )
    );
}

printWelcomeBanner();

let packageJson;

try {
    packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
} catch {
    printNoProject();
    printData();
    process.exit(0);
}

printData();

const coreRange = angularCoreRange(packageJson);

if (!coreRange) {
    printNotAngularProject();
} else {
    const majVersion = parseMajor(coreRange);
    printProjectStatus(majVersion);
}
