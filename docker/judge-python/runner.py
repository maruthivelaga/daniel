#!/usr/bin/env python3
"""
Python Code Runner
Executes user code safely with timeout and error handling
"""

import sys
import json
import traceback
import resource
import signal
from io import StringIO

# Timeout handler
def timeout_handler(signum, frame):
    raise TimeoutError("Execution exceeded time limit")

def run_solution(code, test_input):
    """
    Execute user code with a single test case
    
    Args:
        code: User's solution code
        test_input: Input for the test case (dict or primitive)
    
    Returns:
        dict: {success: bool, output: any, error: str, time_ms: float}
    """
    import time
    
    start = time.time()
    result = {
        'success': False,
        'output': None,
        'error': None,
        'time_ms': 0
    }
    
    try:
        # Set memory limit (256MB)
        resource.setrlimit(resource.RLIMIT_AS, (256 * 1024 * 1024, 256 * 1024 * 1024))
        
        # Set timeout (10 seconds)
        signal.signal(signal.SIGALRM, timeout_handler)
        signal.alarm(10)
        
        # Create execution namespace
        namespace = {
            '__builtins__': __builtins__,
            'input_data': test_input
        }
        
        # Execute user code
        exec(code, namespace)
        
        # Find the solution function (should be named in code)
        # For now, assume the last defined function is the solution
        solution_func = None
        for name, obj in namespace.items():
            if callable(obj) and not name.startswith('_'):
                solution_func = obj
        
        if not solution_func:
            result['error'] = "No function found in code"
            return result
        
        # Call function with test input
        if isinstance(test_input, dict):
            output = solution_func(**test_input)
        else:
            output = solution_func(test_input)
        
        # Cancel timeout
        signal.alarm(0)
        
        end = time.time()
        
        result['success'] = True
        result['output'] = output
        result['time_ms'] = (end - start) * 1000
        
    except TimeoutError as e:
        result['error'] = 'TLE'
        result['error_detail'] = str(e)
    except MemoryError:
        result['error'] = 'MLE'
        result['error_detail'] = 'Memory limit exceeded'
    except Exception as e:
        result['error'] = 'RE'
        result['error_detail'] = f"{type(e).__name__}: {str(e)}\n{traceback.format_exc()}"
    finally:
        signal.alarm(0)  # Ensure timeout is cancelled
    
    return result

if __name__ == '__main__':
    # Read input from stdin (JSON format)
    # Expected: {"code": "...", "test_input": {...}}
    
    try:
        input_data = json.loads(sys.stdin.read())
        code = input_data['code']
        test_input = input_data['test_input']
        
        result = run_solution(code, test_input)
        
        # Output result as JSON
        print(json.dumps(result))
        
    except Exception as e:
        error_result = {
            'success': False,
            'output': None,
            'error': 'SYSTEM_ERROR',
            'error_detail': f"Runner error: {str(e)}\n{traceback.format_exc()}"
        }
        print(json.dumps(error_result))
        sys.exit(1)
