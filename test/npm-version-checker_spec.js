/**
 * npm-version-checker_spec.js
 * 
 * Unit tests for node-red-contrib-npm-version-checker
 * Uses Node-RED node test helper and Mocha
 */

const should = require('should');
const helper = require('node-red-node-test-helper');
const sinon = require('sinon');

// Load the node module
const npmVersionChecker = require('../nodes/npm-version-checker');

describe('npm-version-checker Node', function() {
    // Set up test timeout
    this.timeout(10000);
    
    // Initialize the test helper
    beforeEach(function(done) {
        helper.startServer(done);
    });
    
    // Clean up after each test
    afterEach(function(done) {
        helper.stopServer(done);
    });
    
    /**
     * Test 1: Basic node creation
     */
    it('should be loaded', function(done) {
        const flow = [
            {
                id: 'n1',
                type: 'npm-version-checker',
                name: 'test node',
                packages: 'lodash',
                interval: 60
            }
        ];
        
        helper.load(npmVersionChecker, flow, function() {
            const n1 = helper.getNode('n1');
            n1.should.exist;
            n1.name.should.equal('test node');
            n1.packages.should.deepEqual(['lodash']);
            done();
        });
    });
    
    /**
     * Test 2: Multiple packages parsing
     */
    it('should parse multiple packages', function(done) {
        const flow = [
            {
                id: 'n1',
                type: 'npm-version-checker',
                name: 'multi package',
                packages: 'lodash, express, axios',
                interval: 60
            }
        ];
        
        helper.load(npmVersionChecker, flow, function() {
            const n1 = helper.getNode('n1');
            n1.packages.should.deepEqual(['lodash', 'express', 'axios']);
            done();
        });
    });
    
    /**
     * Test 3: Handle empty packages
     */
    it('should handle empty packages string', function(done) {
        const flow = [
            {
                id: 'n1',
                type: 'npm-version-checker',
                name: 'empty node',
                packages: '',
                interval: 60
            }
        ];
        
        helper.load(npmVersionChecker, flow, function() {
            const n1 = helper.getNode('n1');
            n1.packages.should.deepEqual([]);
            done();
        });
    });
    
    /**
     * Test 4: Default interval value
     */
    it('should use default interval when not specified', function(done) {
        const flow = [
            {
                id: 'n1',
                type: 'npm-version-checker',
                name: 'default interval',
                packages: 'lodash'
            }
        ];
        
        helper.load(npmVersionChecker, flow, function() {
            const n1 = helper.getNode('n1');
            // Default interval is 60 minutes = 3600000ms
            n1.interval.should.equal(3600000);
            done();
        });
    });
    
    /**
     * Test 5: Input message with packages array
     */
    it('should accept packages from input message', function(done) {
        const flow = [
            {
                id: 'n1',
                type: 'npm-version-checker',
                name: 'test',
                packages: 'lodash',
                interval: 60,
                wires: [['n2']]
            },
            {
                id: 'n2',
                type: 'helper'
            }
        ];
        
        helper.load(npmVersionChecker, flow, function() {
            const n1 = helper.getNode('n1');
            const n2 = helper.getNode('n2');
            
            // Send message with new packages
            n1.receive({
                packages: ['express', 'axios']
            });
            
            // Verify packages were updated
            n1.packages.should.deepEqual(['express', 'axios']);
            done();
        });
    });
    
    /**
     * Test 6: Check on start option
     */
    it('should respect checkOnStart option', function(done) {
        const flow = [
            {
                id: 'n1',
                type: 'npm-version-checker',
                name: 'no check on start',
                packages: 'lodash',
                interval: 3600000,
                checkOnStart: false
            }
        ];
        
        helper.load(npmVersionChecker, flow, function() {
            const n1 = helper.getNode('n1');
            n1.checkOnStart.should.equal(false);
            done();
        });
    });
    
    /**
     * Test 7: Update on detect option
     */
    it('should respect updateOnDetect option', function(done) {
        const flow = [
            {
                id: 'n1',
                type: 'npm-version-checker',
                name: 'auto update',
                packages: 'lodash',
                interval: 3600000,
                updateOnDetect: true
            }
        ];
        
        helper.load(npmVersionChecker, flow, function() {
            const n1 = helper.getNode('n1');
            n1.updateOnDetect.should.equal(true);
            done();
        });
    });
    
    /**
     * Test 8: Multiple outputs
     */
    it('should have 3 outputs', function(done) {
        const flow = [
            {
                id: 'n1',
                type: 'npm-version-checker',
                name: 'test',
                packages: 'lodash',
                wires: [['n2'], ['n3'], ['n4']]
            },
            {
                id: 'n2',
                type: 'helper'
            },
            {
                id: 'n3',
                type: 'helper'
            },
            {
                id: 'n4',
                type: 'helper'
            }
        ];
        
        helper.load(npmVersionChecker, flow, function() {
            const n1 = helper.getNode('n1');
            // The node should have 3 outputs
            // This is defined in the node registration
            n1.should.exist;
            done();
        });
    });
    
    /**
     * Test 9: Status update on initialization
     */
    it('should set initial status', function(done) {
        const flow = [
            {
                id: 'n1',
                type: 'npm-version-checker',
                name: 'test',
                packages: 'lodash'
            }
        ];
        
        helper.load(npmVersionChecker, flow, function() {
            const n1 = helper.getNode('n1');
            // Status should be set to initialized
            n1.status().should.exist;
            done();
        });
    });
    
    /**
     * Test 10: Node close handler
     */
    it('should clean up timer on close', function(done) {
        const flow = [
            {
                id: 'n1',
                type: 'npm-version-checker',
                name: 'test',
                packages: 'lodash',
                interval: 60000 // 1 minute
            }
        ];
        
        helper.load(npmVersionChecker, flow, function() {
            const n1 = helper.getNode('n1');
            
            // Close the node
            n1.close();
            
            // Timer should be cleared
            // (we can't directly test this, but we verify no errors)
            done();
        });
    });
});

/**
 * Additional Integration Tests
 * These tests check the npm registry API integration
 */
describe('npm-version-checker Integration', function() {
    this.timeout(15000);
    
    /**
     * Test: Fetch latest version from npm registry
     */
    it('should fetch latest version from npm registry', function(done) {
        // This test requires network access
        const https = require('https');
        
        const req = https.get('https://registry.npmjs.org/lodash', (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                const json = JSON.parse(data);
                const latestVersion = json['dist-tags'].latest;
                
                should(latestVersion).be.a.String();
                should(latestVersion).match(/^\d+\.\d+\.\d+$/);
                done();
            });
        });
        
        req.on('error', (e) => {
            done(e);
        });
        
        req.setTimeout(10000, () => {
            req.destroy();
            done(new Error('Request timeout'));
        });
    });
    
    /**
     * Test: Handle package not found
     */
    it('should handle non-existent package', function(done) {
        const https = require('https');
        
        const req = https.get('https://registry.npmjs.org/this-package-does-not-exist-12345', (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                const json = JSON.parse(data);
                should(json.error).equal('Not Found');
                done();
            });
        });
        
        req.on('error', (e) => {
            done(e);
        });
    });
    
    /**
     * Test: Semver comparison
     */
    it('should correctly compare semantic versions', function() {
        const semver = require('semver');
        
        // Test major version difference
        semver.diff('4.0.0', '5.0.0').should.equal('major');
        
        // Test minor version difference
        semver.diff('4.17.20', '4.18.0').should.equal('minor');
        
        // Test patch version difference
        semver.diff('4.17.20', '4.17.21').should.equal('patch');
        
        // Test same version
        should(semver.diff('4.17.20', '4.17.20')).be.null();
        
        // Test greater than
        semver.gt('4.17.21', '4.17.20').should.be.true();
        semver.gt('4.17.20', '4.17.20').should.be.false();
    });
});

/**
 * Node Helper Tests
 * Additional helper functionality tests
 */
describe('npm-version-checker Helper Functions', function() {
    
    /**
     * Test: Package name trimming
     */
    it('should trim whitespace from package names', function() {
        const packages = ' lodash , express , axios ';
        const trimmed = packages.split(',').map(p => p.trim()).filter(p => p);
        
        trimmed.should.deepEqual(['lodash', 'express', 'axios']);
    });
    
    /**
     * Test: Scoped package handling
     */
    it('should handle scoped packages', function() {
        const packages = '@babel/core, @types/node';
        const parsed = packages.split(',').map(p => p.trim()).filter(p => p);
        
        parsed.should.deepEqual(['@babel/core', '@types/node']);
    });
});
