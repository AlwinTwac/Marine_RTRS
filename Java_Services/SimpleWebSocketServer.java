import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import java.security.MessageDigest;
import java.util.Base64;

/**
 * Simple WebSocket Server for MERS
 * Provides basic WebSocket functionality without external dependencies
 */
public class SimpleWebSocketServer {
    private static final int PORT = 8081;
    private static final String WEBSOCKET_MAGIC_STRING = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
    private static final Map<String, PrintWriter> clients = new ConcurrentHashMap<>();
    private static final ExecutorService executor = Executors.newCachedThreadPool();
    
    public static void main(String[] args) {
        System.out.println("Starting MERS Java Services on port " + PORT + "...");
        
        try (ServerSocket serverSocket = new ServerSocket(PORT)) {
            System.out.println("✅ MERS Java Services started successfully!");
            System.out.println("📡 WebSocket endpoint: ws://localhost:" + PORT + "/ws");
            System.out.println("🔗 Health check: http://localhost:" + PORT + "/actuator/health");
            System.out.println("Press Ctrl+C to stop the server");
            
            while (true) {
                Socket clientSocket = serverSocket.accept();
                executor.submit(new ClientHandler(clientSocket));
            }
        } catch (IOException e) {
            System.err.println("❌ Error starting server: " + e.getMessage());
        }
    }
    
    static class ClientHandler implements Runnable {
        private Socket socket;
        private BufferedReader in;
        private PrintWriter out;
        private String clientId;
        
        public ClientHandler(Socket socket) {
            this.socket = socket;
            this.clientId = "client_" + System.currentTimeMillis();
        }
        
        @Override
        public void run() {
            try {
                in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
                out = new PrintWriter(socket.getOutputStream(), true);
                
                String request = readHttpRequest();
                
                if (request.contains("GET /actuator/health")) {
                    handleHealthCheck();
                } else if (request.contains("GET /ws") && request.contains("Upgrade: websocket")) {
                    handleWebSocketUpgrade(request);
                } else {
                    handleHttpRequest(request);
                }
                
            } catch (Exception e) {
                System.err.println("Error handling client: " + e.getMessage());
            } finally {
                cleanup();
            }
        }
        
        private String readHttpRequest() throws IOException {
            StringBuilder request = new StringBuilder();
            String line;
            
            while ((line = in.readLine()) != null && !line.isEmpty()) {
                request.append(line).append("\n");
            }
            
            return request.toString();
        }
        
        private void handleHealthCheck() throws IOException {
            String response = "HTTP/1.1 200 OK\r\n" +
                            "Content-Type: application/json\r\n" +
                            "Access-Control-Allow-Origin: *\r\n" +
                            "Content-Length: 85\r\n" +
                            "\r\n" +
                            "{\"status\":\"UP\",\"service\":\"MERS Java Services\",\"timestamp\":\"" + 
                            new Date().toString() + "\"}";
            
            out.print(response);
            out.flush();
            System.out.println("✅ Health check requested from " + socket.getRemoteSocketAddress());
        }
        
        private void handleWebSocketUpgrade(String request) throws Exception {
            String webSocketKey = extractWebSocketKey(request);
            if (webSocketKey == null) {
                out.print("HTTP/1.1 400 Bad Request\r\n\r\n");
                return;
            }
            
            String acceptKey = generateWebSocketAccept(webSocketKey);
            
            String response = "HTTP/1.1 101 Switching Protocols\r\n" +
                            "Upgrade: websocket\r\n" +
                            "Connection: Upgrade\r\n" +
                            "Sec-WebSocket-Accept: " + acceptKey + "\r\n" +
                            "\r\n";
            
            out.print(response);
            out.flush();
            
            clients.put(clientId, out);
            System.out.println("🔗 WebSocket client connected: " + clientId);
            
            // Send welcome message
            sendWebSocketMessage("{\"type\":\"welcome\",\"message\":\"Connected to MERS Java Services\",\"clientId\":\"" + clientId + "\"}");
            
            // Start sending periodic updates
            startPeriodicUpdates();
            
            // Keep connection alive
            handleWebSocketMessages();
        }
        
        private void handleHttpRequest(String request) throws IOException {
            String response = "HTTP/1.1 200 OK\r\n" +
                            "Content-Type: text/html\r\n" +
                            "Access-Control-Allow-Origin: *\r\n" +
                            "\r\n" +
                            "<html><body>" +
                            "<h1>MERS Java Services</h1>" +
                            "<p>Status: Running</p>" +
                            "<p>WebSocket: ws://localhost:" + PORT + "/ws</p>" +
                            "<p>Health: <a href='/actuator/health'>/actuator/health</a></p>" +
                            "</body></html>";
            
            out.print(response);
            out.flush();
        }
        
        private String extractWebSocketKey(String request) {
            String[] lines = request.split("\n");
            for (String line : lines) {
                if (line.startsWith("Sec-WebSocket-Key:")) {
                    return line.substring(18).trim();
                }
            }
            return null;
        }
        
        private String generateWebSocketAccept(String key) throws Exception {
            String combined = key + WEBSOCKET_MAGIC_STRING;
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] digest = md.digest(combined.getBytes());
            return Base64.getEncoder().encodeToString(digest);
        }
        
        private void sendWebSocketMessage(String message) {
            try {
                byte[] messageBytes = message.getBytes("UTF-8");
                byte[] frame = new byte[messageBytes.length + 2];
                
                frame[0] = (byte) 0x81; // Text frame, final fragment
                frame[1] = (byte) messageBytes.length; // Payload length
                
                System.arraycopy(messageBytes, 0, frame, 2, messageBytes.length);
                
                socket.getOutputStream().write(frame);
                socket.getOutputStream().flush();
            } catch (Exception e) {
                System.err.println("Error sending WebSocket message: " + e.getMessage());
            }
        }
        
        private void startPeriodicUpdates() {
            Timer timer = new Timer();
            timer.scheduleAtFixedRate(new TimerTask() {
                @Override
                public void run() {
                    if (socket.isClosed()) {
                        timer.cancel();
                        return;
                    }
                    
                    String update = String.format(
                        "{\"type\":\"system_update\",\"timestamp\":\"%s\",\"active_connections\":%d}",
                        new Date().toString(),
                        clients.size()
                    );
                    
                    sendWebSocketMessage(update);
                }
            }, 10000, 30000); // Send update every 30 seconds after 10 second delay
        }
        
        private void handleWebSocketMessages() {
            try {
                while (!socket.isClosed()) {
                    // Simple keep-alive - in a full implementation, 
                    // we would parse incoming WebSocket frames here
                    Thread.sleep(1000);
                }
            } catch (Exception e) {
                // Connection closed
            }
        }
        
        private void cleanup() {
            try {
                clients.remove(clientId);
                if (socket != null && !socket.isClosed()) {
                    socket.close();
                }
                System.out.println("🔌 Client disconnected: " + clientId);
            } catch (IOException e) {
                System.err.println("Error during cleanup: " + e.getMessage());
            }
        }
    }
}
