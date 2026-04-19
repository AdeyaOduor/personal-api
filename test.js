// test.js
const http = require('http');

const BASE_URL = 'http://localhost:3000';

const tests = [
    {
        name: 'Root endpoint',
        url: '/',
        expectedStatus: 200,
        expectedBody: { message: "API is running" }
    },
    {
        name: 'Health endpoint',
        url: '/health',
        expectedStatus: 200,
        expectedBody: { message: "healthy" }
    },
    {
        name: 'Me endpoint',
        url: '/me',
        expectedStatus: 200,
        expectedBody: {
            name: "Adeya David",
            email: "hngdevops@hotmail.com",
            github: "https://github.com/HngDevops"
        }
    },
    {
        name: '404 endpoint',
        url: '/invalid',
        expectedStatus: 404,
        expectedBody: { message: "Endpoint not found" }
    }
];

async function runTests() {
    console.log('🧪 Running API tests...\n');
    
    for (const test of tests) {
        const startTime = Date.now();
        
        try {
            const response = await new Promise((resolve, reject) => {
                http.get(`${BASE_URL}${test.url}`, (res) => {
                    let data = '';
                    res.on('data', chunk => data += chunk);
                    res.on('end', () => {
                        resolve({
                            statusCode: res.statusCode,
                            headers: res.headers,
                            body: data
                        });
                    });
                }).on('error', reject);
            });
            
            const responseTime = Date.now() - startTime;
            const contentType = response.headers['content-type'];
            
            let body;
            try {
                body = JSON.parse(response.body);
            } catch (e) {
                body = response.body;
            }
            
            // Check status code
            const statusMatch = response.statusCode === test.expectedStatus;
            
            // Check content type
            const contentTypeMatch = contentType && contentType.includes('application/json');
            
            // Check response time
            const timeMatch = responseTime < 500;
            
            // Check body content
            let bodyMatch = true;
            if (test.expectedBody) {
                for (const [key, value] of Object.entries(test.expectedBody)) {
                    if (body[key] !== value) {
                        bodyMatch = false;
                        break;
                    }
                }
            }
            
            const passed = statusMatch && contentTypeMatch && timeMatch && bodyMatch;
            
            console.log(`${passed ? '✅' : '❌'} ${test.name}`);
            console.log(`   Status: ${response.statusCode} (expected ${test.expectedStatus}) ${statusMatch ? '✓' : '✗'}`);
            console.log(`   Content-Type: ${contentType || 'missing'} ${contentTypeMatch ? '✓' : '✗'}`);
            console.log(`   Response Time: ${responseTime}ms ${timeMatch ? '✓' : '✗'} (must be <500ms)`);
            console.log(`   Body: ${JSON.stringify(body)} ${bodyMatch ? '✓' : '✗'}`);
            console.log('');
            
        } catch (error) {
            console.log(`❌ ${test.name}`);
            console.log(`   Error: ${error.message}`);
            console.log('');
        }
    }
    
    console.log('🏁 Tests completed');
}

// Start server then run tests
const { spawn } = require('child_process');
const server = spawn('node', ['src/server.js'], {
    detached: false,
    stdio: 'pipe'
});

server.stdout.on('data', (data) => {
    console.log(data.toString());
    if (data.toString().includes('running on port')) {
        setTimeout(() => {
            runTests().then(() => {
                server.kill();
                process.exit(0);
            });
        }, 1000);
    }
});

server.stderr.on('data', (data) => {
    console.error(data.toString());
});

setTimeout(() => {
    console.log('Test timeout');
    server.kill();
    process.exit(1);
}, 10000);