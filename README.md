# node-red-contrib-you-npm-version-checker

[![NPM version](https://badge.fury.io/js/node-red-contrib-you-npm-version-checker.svg)](https://www.npmjs.com/package/node-red-contrib-you-npm-version-checker)
[![Node-RED](https://img.shields.io/badge/Node--RED-compatible-brightgreen.svg)](https://nodered.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A Node-RED custom node for checking npm package versions against the official npm registry.

## Overview

This node monitors npm packages and compares their installed versions with the latest versions available on the npm registry. It provides:

- **Version checking**: Compares installed vs. latest versions
- **Semver support**: Identifies major/minor/patch differences
- **Periodic checks**: Configurable automatic checking interval
- **Programmatic updates**: Trigger npm installs from within Node-RED
- **Status reporting**: Visual feedback in the Node-RED editor

## Installation

### Using npm (recommended)

```bash
cd ~/.node-red
npm install node-red-contrib-you-npm-version-checker
```

Then restart Node-RED.

### Local Development with Docker

This project includes a Docker Compose setup for local testing of the node within a Node-RED container.

#### Prerequisites

- Docker and Docker Compose installed
- A Docker network named `ys_tools_net` (optional - can be removed from docker-compose.yml)

#### Quick Start

1. **Build and start the container:**

```bash
# Start Node-RED in Docker
npm run docker:start
```

2. **Access Node-RED:**
   - Open http://localhost:1880
   - The node should appear in the node palette

3. **Update the node and restart:**

After making changes to the node code, run:

```bash
npm run update
```

This command will:
- Build the npm package (`npm pack`)
- Move the tarball to the `data/` folder
- Reinstall dependencies in the data folder
- Restart the Docker container

4. **View logs:**

```bash
npm run docker:logs
```

5. **Stop the container:**

```bash
npm run docker:stop
```

#### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run docker:start` | Start Node-RED container |
| `npm run docker:stop` | Stop Node-RED container |
| `npm run docker:restart` | Restart Node-RED container |
| `npm run docker:logs` | View container logs |
| `npm run update` | Build, install, and restart |

#### Data Directory

The `data/` folder contains:
- `flows.json` - Node-RED flow definitions
- `settings.js` - Node-RED configuration
- `package.json` - Project dependencies
- `node_modules/` - Installed npm packages

### Manual Installation

```bash
cd ~/.node-red/nodes
git clone https://github.com/yourusername/node-red-contrib-you-npm-version-checker.git
cd node-red-contrib-you-npm-version-checker
npm install
```

## Usage

### Basic Setup

1. Drag the **npm version checker** node from the Function category into your flow
2. Configure the packages to monitor (comma-separated list)
3. Set the check interval (in minutes)
4. Connect an input (inject node) to trigger checks

### Input Messages

| Property | Type | Description |
|----------|------|-------------|
| *(any)* | any | Sending any message triggers a version check |
| `msg.packages` | array | Override configured packages with this array |
| `msg.update` | boolean | Set to `true` to trigger a package update |
| `msg.package` | string | Package name to update (required if `msg.update` is true) |

### Output Messages

The node has **3 outputs**:

#### Output 1: All Results
Complete array of all package check results:
```json
{
  "payload": [
    {
      "package": "lodash",
      "installed": "4.17.20",
      "latest": "4.17.21",
      "outdated": true,
      "diff": "patch",
      "error": null
    },
    {
      "package": "express",
      "installed": "4.18.0",
      "latest": "4.18.2",
      "outdated": true,
      "diff": "minor"
    }
  ],
  "summary": {
    "total": 2,
    "outdated": 2,
    "upToDate": 0,
    "errors": 0
  },
  "timestamp": 1699999999999
}
```

#### Output 2: Summary Only
Summary information about the check:
```json
{
  "packages": ["lodash", "express"],
  "timestamp": 1699999999999,
  "summary": {
    "total": 2,
    "outdated": 2,
    "upToDate": 0
  }
}
```

#### Output 3: Outdated Packages Only
Individual messages for each outdated package:
```json
{
  "payload": {
    "package": "lodash",
    "installed": "4.17.20",
    "latest": "4.17.21",
    "outdated": true,
    "diff": "patch"
  },
  "topic": "outdated:lodash"
}
```

### Version Difference Values

The `diff` field indicates the type of version change:

- `major`: Breaking change (e.g., 4.x.x → 5.0.0)
- `minor`: New feature (e.g., 4.17.x → 4.18.0)
- `patch`: Bug fix (e.g., 4.17.20 → 4.17.21)
- `none`: Already up to date
- `not-installed`: Package not found in local node_modules
- `unknown`: Unable to determine difference

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| Name | string | npm version checker | Display name in Node-RED |
| Packages | string | (empty) | Comma-separated package names |
| Check Interval | number | 60 | Minutes between automatic checks |
| Check on Start | boolean | true | Run check when node starts |
| Auto-update | boolean | false | Auto-update outdated packages |

## Example Flows

### Simple Package Monitor

```
[{"id":"1","type":"inject","z":"flow","name":"Check now","repeat":"","crontab":"","once":false,"onceDelay":0.1,"topic":"","payload":"","payloadType":"date","x":120,"y":100,"wires":[["2"]]},
 {"id":"2","type":"npm-version-checker","z":"flow","name":"Check packages","packages":"lodash,express,axios","interval":60,"checkOnStart":true,"updateOnDetect":false,"x":300,"y":100,"wires":[["3"],["4"],["5"]]},
 {"id":"3","type":"debug","z":"flow","name":"All results","active":true,"tosidebar":true,"console":false,"tostatus":false,"complete":"payload","targetType":"msg","x":550,"y":60,"wires":[]},
 {"id":"4","type":"debug","z":"flow","name":"Summary","active":true,"tosidebar":true,"console":false,"tostatus":false,"complete":"summary","targetType":"msg","x":550,"y":100,"wires":[]},
 {"id":"5","type":"debug","z":"flow","name":"Outdated","active":true,"tosidebar":true,"console":false,"tostatus":false,"complete":"payload","targetType":"msg","x":550,"y":140,"wires":[]}]
```

### Dynamic Package List

```
[{"id":"1","type":"inject","z":"flow","name":"Set packages via msg","topic":"","payload":"[\"lodash\",\"express\",\"axios\",\"moment\"]","payloadType":"json","x":120,"y":100,"wires":[["2"]]},
 {"id":"2","type":"npm-version-checker","z":"flow","name":"","packages":"","interval":60,"x":320,"y":100,"wires":[["3"]]},
 {"id":"3","type":"debug","z":"flow","name":"Results","active":true,"tosidebar":true,"console":false,"tostatus":false,"complete":"payload","targetType":"msg","x":520,"y":100,"wires":[]}]
```

### Trigger Package Update

```
[{"id":"1","type":"inject","z":"flow","name":"Update lodash","topic":"","payload":"{\"update\":true,\"package\":\"lodash\"}","payloadType":"json","x":120,"y":100,"wires":[["2"]]},
 {"id":"2","type":"npm-version-checker","z":"flow","name":"Check packages","packages":"lodash","interval":60,"x":340,"y":100,"wires":[["3"]]},
 {"id":"3","type":"debug","z":"flow","name":"Update result","active":true,"tosidebar":true,"console":false,"tostatus":false,"complete":"payload","targetType":"msg","x":560,"y":100,"wires":[]}]
```

### Complete Dashboard Example

```
[{"id":"a1","type":"tab","label":"NPM Version Checker"},
 {"id":"a2","type":"inject","z":"a1","name":"Check now","repeat":"","crontab":"","once":true,"onceDelay":0.1,"topic":"","payload":"","payloadType":"date","x":100,"y":100,"wires":[["a3"]]},
 {"id":"a3","type":"npm-version-checker","z":"a1","name":"Check packages","packages":"lodash,express,axios,moment,request","interval":60,"checkOnStart":true,"updateOnDetect":false,"x":280,"y":100,"wires":[["a4"],["a5"],["a6"]]},
 {"id":"a4","type":"json","z":"a1","name":"","action":"","property":"payload","x":500,"y":60,"wires":[["a7"]]},
 {"id":"a5","type":"json","z":"a1","name":"","action":"","property":"payload","x":500,"y":100,"wires":[["a8"]]},
 {"id":"a6","type":"json","z":"a1","name":"","action":"","property":"payload","x":500,"y":140,"wires":[["a9"]]},
 {"id":"a7","type":"debug","z":"a1","name":"All results","active":true,"tosidebar":true,"console":false,"tostatus":false,"complete":"false","targetType":"msg","x":700,"y":60,"wires":[]},
 {"id":"a8","type":"debug","z":"a1","name":"Summary","active":true,"tosidebar":true,"console":false,"tostatus":false,"complete":"false","targetType":"msg","x":700,"y":100,"wires":[]},
 {"id":"a9","type":"debug","z":"a1","name":"Outdated","active":true,"tosidebar":true,"console":false,"tostatus":false,"complete":"false","targetType":"msg","x":700,"y":140,"wires":[]}]
```

## Importing Example Flows

To import an example flow:

1. Open Node-RED
2. Click Menu → Import → Clipboard
3. Paste the flow JSON
4. Click Import

## Dependencies

- **semver** (^7.5.4): Semantic version parsing and comparison
- **Node-RED** (^3.1.0): Required peer dependency

## Node Status Indicators

The node displays status in the Node-RED editor:

| Status | Color | Meaning |
|--------|-------|---------|
| Ready | Grey | Node initialized, no check scheduled |
| Checking... | Blue | Currently checking packages |
| Up to date | Green | All packages are current |
| X outdated | Red | One or more packages need updating |
| Error | Red | Check failed (see debug panel) |

## Common Issues

### "Package not found" errors

- Ensure the package name is correct (check npmjs.com)
- For scoped packages, use the full name (e.g., `@babel/core`)

### "No published version" errors

- The package may be private
- The package may have been unpublished from npm

### Timeout errors

- Check your internet connection
- The npm registry may be slow (try again later)

## Development

### Running Tests

```bash
npm test
```

### Project Structure

```
node-red-contrib-you-npm-version-checker/
├── nodes/
│   ├── npm-version-checker.js   # Main node implementation
│   └── npm-version-checker.html # Editor configuration
├── test/
│   └── npm-version-checker_spec.js  # Unit tests
├── examples/
│   └── flow.json                 # Example flows
├── data/
│   ├── flows.json                # Node-RED flows (gitignored)
│   ├── settings.js               # Node-RED settings
│   └── package.json              # Project dependencies
├── docker-compose.yml           # Docker configuration
├── package.json                  # NPM package configuration
├── README.md                     # This file
└── LICENSE                       # MIT License
```

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Contributing

Contributions welcome! Please submit issues and pull requests on GitHub.
