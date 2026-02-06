/**
 * Greenfield Storage Tools
 *
 * MCP tools for Greenfield storage operations (buckets, objects)
 * Based on: https://github.com/bnb-chain/bnbchain-mcp
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { getGreenFieldClient, parseNetwork, getNetworkConfig } from '../services/client.js'
import { VISIBILITY_TYPES, REDUNDANCY_TYPES } from '../constants.js'
import { mcpToolRes } from '../../utils/response.js'
import { logger } from '../../utils/logger.js'

export function registerStorageTools(server: McpServer) {
  // Create bucket
  server.tool(
    'gnfd_create_bucket',
    'Create a new bucket in Greenfield storage',
    {
      privateKey: z.string().describe('Private key for signing'),
      bucketName: z.string().describe('Name of the bucket to create'),
      visibility: z.enum(['public', 'private']).optional().describe('Bucket visibility (default: public)'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ privateKey, bucketName, visibility = 'public', network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)
        const config = getNetworkConfig(gnfdNetwork)

        logger.info(`Creating bucket: ${bucketName} on ${gnfdNetwork}`)

        // Get storage providers
        const sps = await client.sp.getStorageProviders()
        const primarySp = sps[0]

        if (!primarySp) {
          throw new Error('No storage providers available')
        }

        // Create bucket transaction
        const createBucketTx = await client.bucket.createBucket({
          bucketName,
          creator: '', // Will be derived from private key
          visibility: visibility === 'public' ? VISIBILITY_TYPES.PUBLIC_READ : VISIBILITY_TYPES.PRIVATE,
          chargedReadQuota: '0',
          primarySpAddress: primarySp.operatorAddress
        })

        // Simulate first
        const simulateInfo = await createBucketTx.simulate({
          denom: 'BNB'
        })

        // Broadcast transaction
        const txResponse = await createBucketTx.broadcast({
          denom: 'BNB',
          gasLimit: Number(simulateInfo.gasLimit),
          gasPrice: simulateInfo.gasPrice,
          payer: '', // Derived from private key
          granter: '',
          privateKey
        })

        return mcpToolRes.success({
          success: true,
          bucketName,
          transactionHash: txResponse.transactionHash,
          network: gnfdNetwork,
          visibility,
          storageProvider: primarySp.operatorAddress
        })
      } catch (error) {
        return mcpToolRes.error(error, 'creating bucket')
      }
    }
  )

  // List buckets
  server.tool(
    'gnfd_list_buckets',
    'List all buckets owned by an address',
    {
      address: z.string().describe('Owner address'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ address, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        logger.info(`Listing buckets for: ${address}`)

        const buckets = await client.bucket.listBuckets({
          address
        })

        return mcpToolRes.success({
          owner: address,
          bucketCount: buckets.bucketInfos?.length || 0,
          buckets: buckets.bucketInfos?.map(b => ({
            name: b.bucketName,
            id: b.id,
            visibility: b.visibility,
            createAt: b.createAt,
            sourceType: b.sourceType
          })) || [],
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'listing buckets')
      }
    }
  )

  // Get bucket info
  server.tool(
    'gnfd_get_bucket_info',
    'Get detailed information about a bucket',
    {
      bucketName: z.string().describe('Name of the bucket'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ bucketName, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        const bucketInfo = await client.bucket.headBucket(bucketName)

        return mcpToolRes.success({
          bucketName,
          id: bucketInfo.bucketInfo?.id,
          owner: bucketInfo.bucketInfo?.owner,
          visibility: bucketInfo.bucketInfo?.visibility,
          sourceType: bucketInfo.bucketInfo?.sourceType,
          createAt: bucketInfo.bucketInfo?.createAt,
          paymentAddress: bucketInfo.bucketInfo?.paymentAddress,
          primarySpId: bucketInfo.bucketInfo?.primarySpId,
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting bucket info')
      }
    }
  )

  // Delete bucket
  server.tool(
    'gnfd_delete_bucket',
    'Delete a bucket (must be empty)',
    {
      privateKey: z.string().describe('Private key for signing'),
      bucketName: z.string().describe('Name of the bucket to delete'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ privateKey, bucketName, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        logger.info(`Deleting bucket: ${bucketName}`)

        const deleteTx = await client.bucket.deleteBucket({
          bucketName,
          operator: '' // Derived from private key
        })

        const simulateInfo = await deleteTx.simulate({
          denom: 'BNB'
        })

        const txResponse = await deleteTx.broadcast({
          denom: 'BNB',
          gasLimit: Number(simulateInfo.gasLimit),
          gasPrice: simulateInfo.gasPrice,
          payer: '',
          granter: '',
          privateKey
        })

        return mcpToolRes.success({
          success: true,
          bucketName,
          transactionHash: txResponse.transactionHash,
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'deleting bucket')
      }
    }
  )

  // List objects in bucket
  server.tool(
    'gnfd_list_objects',
    'List all objects in a bucket',
    {
      bucketName: z.string().describe('Name of the bucket'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ bucketName, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        const objects = await client.object.listObjects({
          bucketName
        })

        return mcpToolRes.success({
          bucketName,
          objectCount: objects.objectInfos?.length || 0,
          objects: objects.objectInfos?.map(o => ({
            name: o.objectName,
            id: o.id,
            size: o.payloadSize,
            contentType: o.contentType,
            visibility: o.visibility,
            createAt: o.createAt
          })) || [],
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'listing objects')
      }
    }
  )

  // Get object info
  server.tool(
    'gnfd_get_object_info',
    'Get detailed information about an object',
    {
      bucketName: z.string().describe('Name of the bucket'),
      objectName: z.string().describe('Name of the object'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ bucketName, objectName, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        const objectInfo = await client.object.headObject(bucketName, objectName)

        return mcpToolRes.success({
          bucketName,
          objectName,
          id: objectInfo.objectInfo?.id,
          owner: objectInfo.objectInfo?.owner,
          size: objectInfo.objectInfo?.payloadSize,
          contentType: objectInfo.objectInfo?.contentType,
          visibility: objectInfo.objectInfo?.visibility,
          createAt: objectInfo.objectInfo?.createAt,
          checksums: objectInfo.objectInfo?.checksums,
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'getting object info')
      }
    }
  )

  // Delete object
  server.tool(
    'gnfd_delete_object',
    'Delete an object from a bucket',
    {
      privateKey: z.string().describe('Private key for signing'),
      bucketName: z.string().describe('Name of the bucket'),
      objectName: z.string().describe('Name of the object to delete'),
      network: z.string().optional().describe('Network: mainnet or testnet (default: testnet)')
    },
    async ({ privateKey, bucketName, objectName, network }) => {
      try {
        const gnfdNetwork = parseNetwork(network)
        const client = getGreenFieldClient(gnfdNetwork)

        logger.info(`Deleting object: ${bucketName}/${objectName}`)

        const deleteTx = await client.object.deleteObject({
          bucketName,
          objectName,
          operator: ''
        })

        const simulateInfo = await deleteTx.simulate({
          denom: 'BNB'
        })

        const txResponse = await deleteTx.broadcast({
          denom: 'BNB',
          gasLimit: Number(simulateInfo.gasLimit),
          gasPrice: simulateInfo.gasPrice,
          payer: '',
          granter: '',
          privateKey
        })

        return mcpToolRes.success({
          success: true,
          bucketName,
          objectName,
          transactionHash: txResponse.transactionHash,
          network: gnfdNetwork
        })
      } catch (error) {
        return mcpToolRes.error(error, 'deleting object')
      }
    }
  )
}
