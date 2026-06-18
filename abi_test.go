package qjs_test

import (
	"testing"

	"github.com/fastschema/qjs"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func readStaticString(t *testing.T, rt *qjs.Runtime, ptrFn string, lenFn string) string {
	t.Helper()

	addr := rt.Call(ptrFn).Uint32()
	size := rt.Call(lenFn).Uint32()
	require.NotZero(t, addr)
	require.NotZero(t, size)

	value, err := rt.Mem().ReadString(addr, size)
	require.NoError(t, err)
	return value
}

func TestWasmABIMetadata(t *testing.T) {
	rt := must(qjs.New())
	defer rt.Close()

	assert.Equal(t, uint32(1), rt.Call("qjs_abi_version").Uint32())

	features := rt.Call("qjs_abi_features").Uint32()
	assert.NotZero(t, features)
	assert.Equal(t, uint32(0x07), features)

	assert.Equal(t, "woqjs/qjs.wasm", readStaticString(t, rt, "qjs_engine_name_ptr", "qjs_engine_name_len"))
	assert.Equal(t, "0.15.1", readStaticString(t, rt, "qjs_engine_version_ptr", "qjs_engine_version_len"))
}
