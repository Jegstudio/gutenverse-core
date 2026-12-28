import { getBlockType, registerBlockType } from '@wordpress/blocks';
import { doAction } from '@wordpress/hooks';
import { isBlockActive } from 'gutenverse-core/helper';
import { getBlockRegistrationSettings, updateBlockList } from 'gutenverse-core/editor-helper';
export { dataStore } from 'gutenverse-core/store';

const registerBlocks = () => {
    const r = require.context('./', true, /index\.js$/);

    r.keys().forEach(key => {
        const { settings, metadata, name } = r(key);

        name && updateBlockList({ name, settings, metadata });

        if (window?.GutenverseConfig && name && !getBlockType(name) && isBlockActive(name)) {
            registerBlockType(name, getBlockRegistrationSettings(name, settings, metadata));
        }
    });
};

(() => {
    doAction('gutenverse.before.register.block');
    registerBlocks();
    doAction('gutenverse.after.register.block');
})();
