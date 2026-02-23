/**
 * Node-RED Configuration File
 * 
 * This is the runtime configuration for Node-RED.
 * Copy this file to /data/settings.js in the container
 * or mount a custom settings file.
 */

module.exports = {
    /** The maximum size of the flow that can be deployed, in bytes. */
    flowFileMaxSize: 524288,

    /** To enable more verbose logging set this to true */
    verbose: false,

    /** The user directory to hold all flow and settings files */
    userDir: '/data',

    /** The file containing the flow definitions */
    flowFile: 'flows.json',

    /** Credentials file */
    credentialsFile: 'flows_cred.json',

    // Console logging configuration
    logging: {
        console: {
            level: 'info',
            metrics: false,
            audit: false
        }
    },

    /** Nodes to exclude from the palette */
    // paletteCategories: ['subflows', 'function', 'network', 'social', 'storage', 'analysis', 'advanced'],

    /** Theme settings */
    theme: {
        'page': {
            'title': 'Node-RED - npm-version-checker',
            'favicon': '/favicon.ico'
        },
        'header': {
            'title': 'Node-RED - npm-version-checker',
            'image': '/red/images/node-red-icon.svg' // or null to remove image
        },
        'asset': {
            'red': (req, res) => {
                res.sendFile('red.min.js', {root: __dirname + '/public/'});
            }
        }
    },

    /** Enable module clustering */
    // clusterEnabled: false,

    /** Function nodes - context storage */
    contextStorage: {
        default: {
            module: 'localfilesystem'
        }
    },

    /** Export settings */
    exportGlobalContextKeys: false,

    /** Security */
    adminAuth: {
        type: 'credentials',
        users: [
            {
                username: 'admin',
                password: '$2a$08$8QqV7x8QqV7x8QqV7x8QqV7x8QqV7x8QqV7x8QqV7x8QqV7x8QqV7x', // password: node-red
                permissions: '*'
            }
        ]
    },

    /** HTTPS configuration (optional) */
    // https: {
    //     key: require('fs').readFileSync('/data/key.pem'),
    //     cert: require('fs').readFileSync('/data/cert.pem')
    // },

    /** Runtime state persistence */
    // runtimeState: {
    //     enabled: true,
    //     persistence: {
    //         module: 'localfilesystem'
    //     }
    // }
}
