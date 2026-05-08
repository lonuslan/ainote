#!/bin/bash
# Set up MSVC environment for building Tauri app

export CARGO_HOME="/d/rust/cargo"
export RUSTUP_HOME="/d/rust/rustup"

VSPATH="/c/Program Files (x86)/Microsoft Visual Studio/2022/BuildTools"
MSVC_BIN="$VSPATH/VC/Tools/MSVC/14.44.35207/bin/Hostx64/x64"
SDK_BIN="/c/Program Files (x86)/Windows Kits/10/bin/10.0.26100.0/x64"
SDK_LIB="/c/Program Files (x86)/Windows Kits/10/Lib/10.0.26100.0"
UCRT_LIB="$SDK_LIB/ucrt/x64"
UCRT_INC="/c/Program Files (x86)/Windows Kits/10/Include/10.0.26100.0/ucrt"

export PATH="$MSVC_BIN:$SDK_BIN:$PATH"
export LIB="$VSPATH/VC/Tools/MSVC/14.44.35207/lib/x64;$SDK_LIB/um/x64;$UCRT_LIB"
export INCLUDE="$VSPATH/VC/Tools/MSVC/14.44.35207/include;$UCRT_INC;$SDK_LIB/../Include/10.0.26100.0/shared;$SDK_LIB/../Include/10.0.26100.0/um"

echo "MSVC environment ready"
