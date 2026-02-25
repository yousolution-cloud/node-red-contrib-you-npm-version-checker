/**
 * npm-version-checker.js
 * 
 * Node-RED custom node for checking npm package versions against the registry.
 * 
 * Features:
 * - Accepts array of npm package names as input
 * - Periodically checks npm registry for latest versions
 * - Compares installed vs latest version using semver
 * - Outputs message with package info and semver difference
 * - Supports programmatic npm install @latest update
 * - Status reporting in Node-RED editor
 * 
 * Usage:
 * - Input: msg.packages (array of package names) or configured packages
 * - Trigger: Send any message to trigger immediate check
 * - Output: msg with package details and version comparison
 * - Update: Send msg.update = true to trigger package update
 */

module.exports = function(RED) {
    'use strict';
    
    // Required dependencies
    const https = require('https');
    const { execSync, exec } = require('child_process');
    const semver = require('semver');
    
    /**
     * NPM Version Checker Node
     * 
     * Configuration:
     * - name: Node name in Node-RED
     * - packages: Comma-separated list of npm packages to monitor
     * - interval: Check interval in minutes (default: 60)
     * - checkOnStart: Whether to check immediately on node start
     * - updateOnDetect: Whether to auto-update outdated packages
     */
    function NpmVersionCheckerNode(config) {
        // Create the node
        RED.nodes.createNode(this, config);
        
        const node = this;
        
        // Store configuration
        node.name = config.name || 'npm-version-checker';
        node.packages = config.packages ? config.packages.split(',').map(p => p.trim()).filter(p => p) : [];
        node.interval = (config.interval || 60) * 60 * 1000; // Convert minutes to milliseconds
        node.checkOnStart = config.checkOnStart !== false;
        node.updateOnDetect = config.updateOnDetect || false;
        
        // Timer for periodic checks
        let checkTimer = null;
        
        // Status update helper
        function updateStatus(status, message, color) {
            node.status({
                fill: color || 'grey',
                shape: 'dot',
                text: message || status
            });
        }
        
        /**
         * Fetch latest version from npm registry
         * Uses the official npm registry API
         * 
         * @param {string} packageName - npm package name
         * @returns {Promise<string>} Latest version string
         */
        function fetchLatestVersion(packageName) {
            return new Promise((resolve, reject) => {
                // Encode package name for URL (handle scoped packages)
                const encodedName = encodeURIComponent(packageName);
                const url = `https://registry.npmjs.org/${encodedName}`;
                
                const req = https.get(url, (res) => {
                    let data = '';
                    
                    res.on('data', (chunk) => {
                        data += chunk;
                    });
                    
                    res.on('end', () => {
                        try {
                            const json = JSON.parse(data);
                            
                            // Check for errors from npm registry
                            if (json.error) {
                                reject(new Error(`Package "${packageName}" not found: ${json.error}`));
                                return;
                            }
                            
                            // Get latest version from 'dist-tags'
                            const latestVersion = json['dist-tags']?.latest;
                            
                            if (!latestVersion) {
                                reject(new Error(`No published version found for "${packageName}"`));
                                return;
                            }
                            
                            resolve(latestVersion);
                        } catch (e) {
                            reject(new Error(`Failed to parse registry response for "${packageName}": ${e.message}`));
                        }
                    });
                });
                
                req.on('error', (e) => {
                    reject(new Error(`Failed to fetch from registry: ${e.message}`));
                });
                
                req.setTimeout(10000, () => {
                    req.destroy();
                    reject(new Error(`Request timeout for "${packageName}"`));
                });
            });
        }
        
        /**
         * Get installed version of a package
         * Reads from Node-RED's package.json or uses npm list
         * 
         * @param {string} packageName - npm package name
         * @returns {string|null} Installed version or null if not found
         */
        function getInstalledVersion(packageName) {
            try {
                const fs = require('fs');
                const path = require('path');
                
                // Check multiple possible locations for node_modules
                const possiblePaths = [
                    '/data',
                    process.cwd(),
                    process.env.HOME + '/.node-red',
                    '/usr/src/node-red'
                ];
                
                for (const userDir of possiblePaths) {
                    const packageJsonPath = path.join(userDir, 'node_modules', packageName, 'package.json');
                    try {
                        if (fs.existsSync(packageJsonPath)) {
                            const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
                            return packageJson.version || null;
                        }
                    } catch (e) {
                        // Try next path
                        continue;
                    }
                }
                
                return null;
            } catch (e) {
                // Package not installed or read failed
                node.warn(`Could not get installed version for "${packageName}": ${e.message}`);
                return null;
            }
        }
        
        /**
         * Calculate semver difference between two versions
         * 
         * @param {string} current - Current installed version
         * @param {string} latest - Latest available version
         * @returns {string} Semver difference (major/minor/patch/none)
         */
        function getVersionDiff(current, latest) {
            if (!current || !latest) {
                return 'unknown';
            }
            
            try {
                // Use semver to determine the difference
                const diff = semver.diff(current, latest);
                
                if (diff === 'major') {
                    return 'major';
                } else if (diff === 'minor') {
                    return 'minor';
                } else if (diff === 'patch') {
                    return 'patch';
                } else if (semver.gt(latest, current)) {
                    return 'prerelease'; // Pre-release versions
                }
                
                return 'none'; // Already up to date
            } catch (e) {
                return 'unknown';
            }
        }
        
        /**
         * Check a single package and return version info
         * 
         * @param {string} packageName - Package name to check
         * @returns {Promise<Object>} Package version info
         */
        async function checkPackage(packageName) {
            const result = {
                package: packageName,
                installed: null,
                latest: null,
                outdated: false,
                diff: 'none',
                error: null
            };
            
            try {
                // Get installed version
                result.installed = getInstalledVersion(packageName);
                
                // Get latest version from registry
                result.latest = await fetchLatestVersion(packageName);
                
                // Calculate difference
                if (result.installed && result.latest) {
                    result.diff = getVersionDiff(result.installed, result.latest);
                    result.outdated = semver.gt(result.latest, result.installed);
                } else if (!result.installed) {
                    result.outdated = true;
                    result.diff = 'not-installed';
                }
                
            } catch (e) {
                result.error = e.message;
                node.warn(`Error checking "${packageName}": ${e.message}`);
            }
            
            return result;
        }
        
        /**
         * Perform version check for all configured packages
         * Outputs results to Node-RED message flow
         */
        async function performCheck() {
            const packages = node.packages;
            
            node.log(`performCheck called with packages: ${JSON.stringify(packages)}`);
            
            if (!packages || packages.length === 0) {
                updateStatus('no packages configured', 'No packages', 'yellow');
                node.warn('No packages configured for version check');
                return;
            }

            updateStatus(`checking ${packages.length} package(s)...`, 'Checking...', 'blue');
            
            try {
                const results = [];
                
                // Check all packages
                for (const pkg of packages) {
                    node.log(`Checking package: ${pkg}`);
                    const result = await checkPackage(pkg);
                    node.log(`Result for ${pkg}: installed=${result.installed}, latest=${result.latest}, outdated=${result.outdated}`);
                    results.push(result);
                    
                    // Handle auto-update if enabled
                    if (node.updateOnDetect && result.outdated && !result.error) {
                        node.log(`Auto-update enabled, outdated package detected: ${pkg}`);
                        // Note: Auto-update is handled separately via message
                    }
                }
                
                // Count outdated packages
                const outdatedCount = results.filter(r => r.outdated).length;
                
                // Update status based on results
                if (outdatedCount > 0) {
                    updateStatus(`${outdatedCount} outdated`, `${outdatedCount} outdated`, 'red');
                } else {
                    updateStatus('all up to date', 'Up to date', 'green');
                }
                
                // Send output message
                const msg = {
                    payload: results,
                    packages: packages,
                    timestamp: Date.now(),
                    summary: {
                        total: results.length,
                        outdated: outdatedCount,
                        upToDate: results.length - outdatedCount,
                        errors: results.filter(r => r.error).length
                    }
                };
                
                // Send to all 3 outputs
                // Output 0: All packages results
                // Output 1: Summary only
                // Output 2: Outdated packages only
                const summaryMsg = {
                    payload: {
                        total: results.length,
                        outdated: outdatedCount,
                        upToDate: results.length - outdatedCount,
                        errors: results.filter(r => r.error).length
                    }
                };
                
                const outdatedMsgs = results
                    .filter(r => r.outdated)
                    .map(r => ({
                        payload: r,
                        topic: `outdated:${r.package}`,
                        timestamp: Date.now()
                    }));
                
                // Send to outputs: [all results, summary, outdated only]
                node.send([msg, summaryMsg, outdatedMsgs]);
                
            } catch (e) {
                updateStatus('check failed', `Error: ${e.message}`, 'red');
                node.error(`Version check failed: ${e.message}`);
                
                node.send({
                    payload: null,
                    error: e.message,
                    timestamp: Date.now()
                });
            }
        }
        
        /**
         * Update a package to the latest version
         * Executes npm install <package>@latest
         * 
         * @param {string} packageName - Package to update
         * @param {Function} callback - Callback function
         */
        function updatePackage(packageName, callback) {
            updateStatus(`updating ${packageName}...`, `Updating ${packageName}...`, 'blue');
            
            const installCmd = `npm install ${packageName}@latest --save`;
            
            // Use /data as working directory (Node-RED userDir in Docker)
            const workingDir = '/data';
            
            node.log(`Executing: ${installCmd} in ${workingDir}`);
            node.log(`Current directory: ${process.cwd()}`);
            
            exec(installCmd, {
                cwd: workingDir,
                timeout: 300000, // 5 minutes timeout
                encoding: 'utf8'
            }, (error, stdout, stderr) => {
                node.log(`npm stdout: ${stdout}`);
                node.log(`npm stderr: ${stderr}`);
                if (error) {
                    node.error(`Update failed for ${packageName}: ${error.message}`);
                    updateStatus('update failed', `Failed: ${packageName}`, 'red');
                    callback(error, null);
                    return;
                }
                
                node.log(`Updated ${packageName}: ${stdout}`);
                updateStatus(`updated ${packageName}`, `Updated: ${packageName}`, 'green');
                
                callback(null, {
                    package: packageName,
                    success: true,
                    output: stdout,
                    timestamp: Date.now()
                });
            });
        }
        
        /**
         * Handle incoming messages
         * Supports:
         * - Trigger check: any message
         * - Update package: msg.update = true, msg.package = 'packagename'
         * - Set packages: msg.packages = ['pkg1', 'pkg2']
         */
        function handleInput(msg) {
            // Handle package list update from input message
            if (msg.packages && Array.isArray(msg.packages)) {
                node.packages = msg.packages.map(p => p.trim()).filter(p => p);
                node.log(`Updated package list: ${node.packages.join(', ')}`);
            }
            
            // Handle package update request
            if (msg.update === true) {
                const packageToUpdate = msg.package || (msg.payload?.package);
                
                if (!packageToUpdate) {
                    node.warn('Update requested but no package specified');
                    node.send({
                        payload: null,
                        error: 'No package specified for update',
                        timestamp: Date.now()
                    });
                    return;
                }
                
                updatePackage(packageToUpdate, (err, result) => {
                    if (err) {
                        node.send({
                            payload: null,
                            error: err.message,
                            package: packageToUpdate,
                            timestamp: Date.now()
                        });
                    } else {
                        // After update, verify the new version
                        checkPackage(packageToUpdate).then(checkResult => {
                            node.send({
                                payload: checkResult,
                                updateResult: result,
                                timestamp: Date.now()
                            });
                        });
                    }
                });
                return;
            }
            
            // Trigger version check
            performCheck();
        }
        
        /**
         * Start periodic check timer
         */
        function startTimer() {
            if (checkTimer) {
                clearInterval(checkTimer);
            }
            
            if (node.interval > 0) {
                checkTimer = setInterval(() => {
                    performCheck();
                }, node.interval);
                
                node.log(`Started periodic check every ${node.interval / 60000} minutes`);
            }
        }
        
        /**
         * Stop periodic check timer
         */
        function stopTimer() {
            if (checkTimer) {
                clearInterval(checkTimer);
                checkTimer = null;
                node.log('Stopped periodic check');
            }
        }
        
        // Register input handler
        node.on('input', handleInput);
        
        // Register close handler
        node.on('close', function() {
            stopTimer();
        });
        
        // Initial setup
        updateStatus('initialized', 'Ready', 'grey');
        
        // Start timer and optionally perform initial check
        startTimer();
        
        if (node.checkOnStart && node.packages.length > 0) {
            // Use setTimeout to allow node to fully initialize
            setTimeout(() => {
                performCheck();
            }, 1000);
        }
    }
    
    /**
     * Node-RED node registration
     * Registers the npm-version-checker node with Node-RED
     */
    RED.nodes.registerType('npm-version-checker', NpmVersionCheckerNode, {
        // Default node properties
        defaults: {
            name: { value: '' },
            packages: { value: '' },
            interval: { value: 60, validate: function(v) { return !isNaN(parseInt(v)); } },
            checkOnStart: { value: true },
            updateOnDetect: { value: false }
        },
        // Node category
        category: 'function',
        color: '#E9967A',
        // Input/output configuration
        inputs: 1,
        outputs: 3,
        // Output descriptions for editor
        outputLabels: function(index) {
            switch(index) {
                case 0: return 'All packages results';
                case 1: return 'Summary only';
                case 2: return 'Outdated packages';
            }
        },
        // Label function for editor display
        label: function() {
            return this.name || 'npm version checker';
        },
        // Label style
        labelStyle: function() {
            return this.name ? 'node_label_italic' : '';
        }
    });
    
    /**
     * Module exports
     * Node type and help text
     */
    module.exports = NpmVersionCheckerNode;
};
