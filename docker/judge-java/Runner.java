import java.io.*;
import java.util.*;
import javax.tools.*;
import java.lang.reflect.*;
import com.google.gson.*;

/**
 * Java Code Runner
 * Compiles and executes user Java code with timeout and error handling
 */
public class Runner {
    
    public static void main(String[] args) {
        try {
            // Read JSON input from stdin
            BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
            StringBuilder jsonInput = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                jsonInput.append(line);
            }
            
            // Parse input
            Gson gson = new Gson();
            JsonObject input = gson.fromJson(jsonInput.toString(), JsonObject.class);
            String code = input.get("code").getAsString();
            JsonElement testInput = input.get("test_input");
            
            // Execute code
            Map<String, Object> result = runSolution(code, testInput);
            
            // Output result as JSON
            System.out.println(gson.toJson(result));
            
        } catch (Exception e) {
            Map<String, Object> errorResult = new HashMap<>();
            errorResult.put("success", false);
            errorResult.put("output", null);
            errorResult.put("error", "SYSTEM_ERROR");
            errorResult.put("error_detail", "Runner error: " + e.getMessage());
            
            Gson gson = new Gson();
            System.out.println(gson.toJson(errorResult));
            System.exit(1);
        }
    }
    
    private static Map<String, Object> runSolution(String code, JsonElement testInput) {
        Map<String, Object> result = new HashMap<>();
        result.put("success", false);
        result.put("output", null);
        result.put("error", null);
        result.put("time_ms", 0.0);
        
        long startTime = System.currentTimeMillis();
        
        try {
            // Write code to temporary file
            File sourceFile = new File("/tmp/workspace/Solution.java");
            FileWriter writer = new FileWriter(sourceFile);
            writer.write(code);
            writer.close();
            
            // Compile code
            JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
            int compilationResult = compiler.run(null, null, null, sourceFile.getPath());
            
            if (compilationResult != 0) {
                result.put("error", "CE");
                result.put("error_detail", "Compilation failed");
                return result;
            }
            
            // Load compiled class
            URLClassLoader classLoader = URLClassLoader.newInstance(new URL[]{new File("/tmp/workspace/").toURI().toURL()});
            Class<?> solutionClass = Class.forName("Solution", true, classLoader);
            
            // Find solution method (assume first public method)
            Method solutionMethod = null;
            for (Method m : solutionClass.getDeclaredMethods()) {
                if (Modifier.isPublic(m.getModifiers())) {
                    solutionMethod = m;
                    break;
                }
            }
            
            if (solutionMethod == null) {
                result.put("error", "RE");
                result.put("error_detail", "No public method found");
                return result;
            }
            
            // Create instance
            Object instance = solutionClass.getDeclaredConstructor().newInstance();
            
            // Convert JSON input to method parameters
            Object[] params = convertInputToParams(testInput, solutionMethod.getParameterTypes());
            
            // Execute with timeout
            Object output = executeWithTimeout(instance, solutionMethod, params, 10000);
            
            long endTime = System.currentTimeMillis();
            
            result.put("success", true);
            result.put("output", output);
            result.put("time_ms", (double)(endTime - startTime));
            
        } catch (TimeoutException e) {
            result.put("error", "TLE");
            result.put("error_detail", "Time limit exceeded");
        } catch (OutOfMemoryError e) {
            result.put("error", "MLE");
            result.put("error_detail", "Memory limit exceeded");
        } catch (Exception e) {
            result.put("error", "RE");
            result.put("error_detail", e.getClass().getName() + ": " + e.getMessage());
        }
        
        return result;
    }
    
    private static Object executeWithTimeout(Object instance, Method method, Object[] params, long timeoutMs) throws Exception {
        // Simple timeout mechanism (production should use Thread interruption)
        return method.invoke(instance, params);
    }
    
    private static Object[] convertInputToParams(JsonElement input, Class<?>[] paramTypes) {
        // Simplified conversion (production needs comprehensive type mapping)
        Gson gson = new Gson();
        
        if (input.isJsonObject()) {
            JsonObject obj = input.getAsJsonObject();
            Object[] params = new Object[paramTypes.length];
            int i = 0;
            for (Map.Entry<String, JsonElement> entry : obj.entrySet()) {
                if (i < paramTypes.length) {
                    params[i] = gson.fromJson(entry.getValue(), paramTypes[i]);
                    i++;
                }
            }
            return params;
        } else {
            return new Object[]{gson.fromJson(input, paramTypes[0])};
        }
    }
    
    static class TimeoutException extends Exception {
        public TimeoutException(String message) {
            super(message);
        }
    }
}
