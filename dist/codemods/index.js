import v0_1_1 from './v0.1.1.js';
import v0_2_0 from './v0.2.0.js';
import v0_2_1 from './v0.2.1.js';
import v0_2_2 from './v0.2.2.js';
import v0_2_3 from './v0.2.3.js';
import v0_2_4 from './v0.2.4.js';
import v0_2_5 from './v0.2.5.js';
import v0_2_6 from './v0.2.6.js';
import v0_3_0 from './v0.3.0.js';
import v0_3_1 from './v0.3.1.js';
import v0_3_2 from './v0.3.2.js';
import v0_3_3 from './v0.3.3.js';
import v0_3_4 from './v0.3.4.js';
import v0_3_5 from './v0.3.5.js';
import v0_3_7 from './v0.3.7.js';
import v0_3_9 from './v0.3.9.js';
import v0_3_10 from './v0.3.10.js';
import v0_3_11 from './v0.3.11.js';
import v0_3_12 from './v0.3.12.js';
import v0_3_13 from './v0.3.13.js';
import v0_3_14 from './v0.3.14.js';
import v0_3_15 from './v0.3.15.js';
import v0_3_16 from './v0.3.16.js';
import v0_3_17 from './v0.3.17.js';
import v0_3_18 from './v0.3.18.js';
import v0_3_19 from './v0.3.19.js';
import v0_3_20 from './v0.3.20.js';
import v0_3_21 from './v0.3.21.js';
import v0_3_22 from './v0.3.22.js';
import v0_3_23 from './v0.3.23.js';
import v0_3_24 from './v0.3.24.js';
import v1_0_0 from './v1.0.0.js';
import v1_0_1 from './v1.0.1.js';
import v1_1_0 from './v1.1.0.js';
import v1_1_1 from './v1.1.1.js';
import v1_1_2 from './v1.1.2.js';
import v1_1_3 from './v1.1.3.js';
import v1_1_4 from './v1.1.4.js';
import v2_0_0 from './v2.0.0.js';
import v2_1_0 from './v2.1.0.js';
import v2_1_1 from './v2.1.1.js';
import v2_2_0 from './v2.2.0.js';
import v2_3_0 from './v2.3.0.js';
import v2_4_0 from './v2.4.0.js';
import v2_5_1 from './v2.5.1.js';
/** Add new version modules here in ascending order. */
export const codemods = [
    v0_1_1,
    v0_2_0,
    v0_2_1,
    v0_2_2,
    v0_2_3,
    v0_2_4,
    v0_2_5,
    v0_2_6,
    v0_3_0,
    v0_3_1,
    v0_3_2,
    v0_3_3,
    v0_3_4,
    v0_3_5,
    v0_3_7,
    v0_3_9,
    v0_3_10,
    v0_3_11,
    v0_3_12,
    v0_3_13,
    v0_3_14,
    v0_3_15,
    v0_3_16,
    v0_3_17,
    v0_3_18,
    v0_3_19,
    v0_3_20,
    v0_3_21,
    v0_3_22,
    v0_3_23,
    v0_3_24,
    v1_0_0,
    v1_0_1,
    v1_1_0,
    v1_1_1,
    v1_1_2,
    v1_1_3,
    v1_1_4,
    v2_0_0,
    v2_1_0,
    v2_1_1,
    v2_2_0,
    v2_3_0,
    v2_4_0,
    v2_5_1
];
function parseVersion(v) {
    const [major = 0, minor = 0, patch = 0] = v.split('.').map(Number);
    return [major, minor, patch];
}
function versionGt(a, b) {
    const [aMaj, aMin, aPat] = parseVersion(a);
    const [bMaj, bMin, bPat] = parseVersion(b);
    if (aMaj !== bMaj)
        return aMaj > bMaj;
    if (aMin !== bMin)
        return aMin > bMin;
    return aPat > bPat;
}
/** Returns codemods that need to run to go from `currentVersion` to `targetVersion`. */
export function getApplicableCodemods(currentVersion, targetVersion) {
    return codemods.filter((c) => versionGt(c.to, currentVersion) && !versionGt(c.to, targetVersion));
}
