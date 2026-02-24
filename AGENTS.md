# AGENTS.md - Development Guidelines

This file provides guidelines and commands for agents working on this Node-RED custom node project.

## Project Overview

- **Project**: node-red-contrib-you-npm-version-checker
- **Type**: Node-RED custom node (JavaScript only, no TypeScript)
- **Test Framework**: Mocha with node-red-node-test-helper
- **Node-RED Version**: 3.x compatible

---

## Build & Test Commands

### Running Tests

```bash
# Run all tests
npm test

# Run a single test file
mocha test/npm-version-checker_spec.js

# Run a single test (using --grep for pattern matching)
mocha test/npm-version-checker_spec.js --grep "should parse multiple packages"

# Run tests with verbose output
mocha test/*_spec.js --verbose

# Run tests with reporter
mocha test/*_spec.js --reporter spec
```

### Docker Commands

```bash
# Start Node-RED in Docker for local testing
npm run docker:start

# Stop Node-RED container
npm run docker:stop

# Restart Node-RED container
npm run docker:restart

# View container logs
npm run docker:logs

# Update node in container (build, install, restart)
npm run update
```

### Build Commands

```bash
# Build npm package tarball
npm run build

# Install dependencies
npm install
```

---

## Code Style Guidelines

### General Rules

1. **Language**: JavaScript only (no TypeScript)
2. **Node.js Version**: >=14.0.0
3. **Strict Mode**: Always use `'use strict';`
4. **Encoding**: UTF-8

### File Structure

```
nodes/
├── npm-version-checker.js    # Main node implementation
└── npm-version-checker.html  # Node-RED editor configuration

test/
└── npm-version-checker_spec.js  # Unit tests
```

### Naming Conventions

| Element | Convention | Example |
|---------|------------|---------|
| Node name | kebab-case | `npm-version-checker` |
| Node function | PascalCase | `NpmVersionCheckerNode` |
| Variables | camelCase | `checkTimer`, `packageName` |
| Constants | UPPER_SNAKE_CASE | `DEFAULT_INTERVAL` |
| Private functions | camelCase with underscore prefix | `_fetchLatestVersion` |
| Files | kebab-case | `npm-version-checker.js` |

### JSDoc Comments

All functions should have JSDoc comments:

```javascript
/**
 * Fetch latest version from npm registry
 * Uses the official npm registry API
 * 
 * @param {string} packageName - npm package name
 * @returns {Promise<string>} Latest version string
 * @throws {Error} If package not found or request fails
 */
function fetchLatestVersion(packageName) {
    // implementation
}
```

### File Header Template

Every `.js` file should start with:

```javascript
/**
 * <filename>
 * 
 * <Description of what the file does>
 * 
 * Features:
 * - Feature 1
 * - Feature 2
 * 
 * Usage:
 * - How to use
 */

module.exports = function(RED) {
    'use strict';
    
    // code
};
```

### Imports

```javascript
// Node.js built-ins
const https = require('https');
const { execSync, exec } = require('child_process');

// npm packages
const semver = require('semver');

// Local modules (if any)
// const myModule = require('./lib/my-module');
```

### Error Handling

- Always use `try/catch` for async operations
- Use descriptive error messages with context
- Log errors using `node.error()` or `node.warn()`
- Reject promises with `Error` objects, not strings

```javascript
// Good
try {
    const json = JSON.parse(data);
    if (json.error) {
        reject(new Error(`Package "${packageName}" not found: ${json.error}`));
        return;
    }
} catch (e) {
    reject(new Error(`Failed to parse registry response: ${e.message}`));
}

// Bad - never do this
catch (e) {
    reject('Parse error');
}
```

### Node-RED Node Patterns

Follow these patterns for Node-RED nodes:

```javascript
module.exports = function(RED) {
    'use strict';
    
    function MyNodeName(config) {
        // 1. Create node
        RED.nodes.createNode(this, config);
        
        // 2. Store config
        const node = this;
        node.name = config.name || 'default';
        
        // 3. Handle input
        node.on('input', function(msg) {
            // process message
            node.send(msg);
        });
        
        // 4. Handle close
        node.on('close', function() {
            // cleanup
        });
    }
    
    // 5. Register node
    RED.nodes.registerType('my-node-name', MyNodeName, {
        defaults: {
            name: { value: '' }
        },
        category: 'function',
        color: '#E9967A',
        inputs: 1,
        outputs: 1
    });
};
```

### Status Reporting

Use `node.status()` to report status in the editor:

```javascript
node.status({
    fill: 'green',  // green, red, yellow, blue, grey
    shape: 'dot',    // dot, ring
    text: 'message'  // status text
});
```

### HTML Templates

- Use data-template for node configuration
- Use data-help-name for help text
- Wrap scripts in IIFE: `(function() { ... })();`

```html
<script type="text/html" data-template-name="my-node">
    <!-- config form -->
</script>

<script type="text/html" data-help-name="my-node">
    <!-- help content -->
</script>

<script type="text/javascript">
    (function() {
        RED.nodes.registerType('my-node', {
            // registration
        });
    })();
</script>
```

### Test Patterns

Use Mocha with should.js and node-red-node-test-helper:

```javascript
const should = require('should');
const helper = require('node-red-node-test-helper');

describe('My Node', function() {
    this.timeout(10000);
    
    beforeEach(function(done) {
        helper.startServer(done);
    });
    
    afterEach(function(done) {
        helper.stopServer(done);
    });
    
    it('should do something', function(done) {
        const flow = [{ id: 'n1', type: 'my-node', name: 'test' }];
        
        helper.load(myNode, flow, function() {
            const n1 = helper.getNode('n1');
            n1.should.exist;
            // assertions
            done();
        });
    });
});
```

### Async/Await Patterns

- Always handle promise rejections
- Use async/await for cleaner async code
- Add timeouts for network requests

```javascript
async function checkPackage(packageName) {
    try {
        const latest = await fetchLatestVersion(packageName);
        return latest;
    } catch (e) {
        node.warn(`Failed to check ${packageName}: ${e.message}`);
        return null;
    }
}
```

### String Formatting

- Use template literals for string interpolation
- Use backticks: `` `Hello ${name}` ``

---

## Common Issues & Solutions

### Test Timeouts

If tests timeout, increase the timeout:
```javascript
this.timeout(15000); // 15 seconds
```

### Network Tests

Integration tests that call external APIs should:
- Have longer timeouts
- Handle network errors gracefully
- Be marked clearly in test descriptions

### Node-RED Module Loading

Ensure the package.json has correct node-red configuration:
```json
{
  "node-red": {
    "nodes": {
      "npm-version-checker": "nodes/npm-version-checker.js"
    }
  }
}
```

---

## Useful Commands

```bash
# Install dependencies
npm install

# Run tests
npm test

# Build tarball
npm run build

# Start local Node-RED
npm run docker:start

# Update and restart
npm run update
```
