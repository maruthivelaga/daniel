#include <iostream>
#include <string>
#include <fstream>
#include <sstream>
#include <chrono>
#include <nlohmann/json.hpp>

using json = nlohmann::json;
using namespace std;
using namespace std::chrono;

/**
 * C++ Code Runner
 * Compiles and executes user C++ code
 */

json runSolution(const string& code, const json& testInput) {
    json result;
    result["success"] = false;
    result["output"] = nullptr;
    result["error"] = nullptr;
    result["time_ms"] = 0.0;
    
    auto start = high_resolution_clock::now();
    
    try {
        // Write code to file
        ofstream codeFile("/tmp/workspace/solution.cpp");
        codeFile << code;
        codeFile.close();
        
        // Compile code
        string compileCmd = "g++ -std=c++17 -O2 -o /tmp/workspace/solution /tmp/workspace/solution.cpp 2>&1";
        FILE* pipe = popen(compileCmd.c_str(), "r");
        if (!pipe) {
            result["error"] = "CE";
            result["error_detail"] = "Compilation process failed";
            return result;
        }
        
        char buffer[128];
        string compileOutput;
        while (fgets(buffer, sizeof(buffer), pipe)) {
            compileOutput += buffer;
        }
        int compileStatus = pclose(pipe);
        
        if (compileStatus != 0) {
            result["error"] = "CE";
            result["error_detail"] = compileOutput;
            return result;
        }
        
        // Execute compiled binary
        // NOTE: This is simplified - production needs proper input piping and output capture
        string execCmd = "/tmp/workspace/solution 2>&1";
        pipe = popen(execCmd.c_str(), "r");
        if (!pipe) {
            result["error"] = "RE";
            result["error_detail"] = "Execution failed";
            return result;
        }
        
        string execOutput;
        while (fgets(buffer, sizeof(buffer), pipe)) {
            execOutput += buffer;
        }
        int execStatus = pclose(pipe);
        
        auto end = high_resolution_clock::now();
        auto duration = duration_cast<milliseconds>(end - start);
        
        if (execStatus != 0) {
            result["error"] = "RE";
            result["error_detail"] = "Runtime error, exit code: " + to_string(execStatus);
            return result;
        }
        
        result["success"] = true;
        result["output"] = execOutput;
        result["time_ms"] = duration.count();
        
    } catch (const exception& e) {
        result["error"] = "RE";
        result["error_detail"] = string("Exception: ") + e.what();
    }
    
    return result;
}

int main() {
    try {
        // Read JSON input from stdin
        json input;
        cin >> input;
        
        string code = input["code"];
        json testInput = input["test_input"];
        
        // Execute solution
        json result = runSolution(code, testInput);
        
        // Output result
        cout << result.dump() << endl;
        
    } catch (const exception& e) {
        json errorResult;
        errorResult["success"] = false;
        errorResult["output"] = nullptr;
        errorResult["error"] = "SYSTEM_ERROR";
        errorResult["error_detail"] = string("Runner error: ") + e.what();
        
        cout << errorResult.dump() << endl;
        return 1;
    }
    
    return 0;
}
