// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, euint32, ebool, externalEbool} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Liking — Privacy-preserving like system using Zama FHEVM
/// @notice All like counters are stored encrypted; counts are incremented with FHE and only post authors can decrypt.
/// @dev Mirrors Zama template FHE usage: FHE.fromExternal + FHE.add/select/and/not/or + FHE.allowThis + FHE.allow
contract Liking is SepoliaConfig {
    struct PostMeta {
        address author;
        bytes32 contentHash; // hash of text/image/summary
        uint64 timestamp;
        bool exists;
    }

    uint256 private _nextPostId;
    mapping(uint256 => PostMeta) private _posts;

    // Encrypted like count per post
    mapping(uint256 => euint32) private _likeCount;

    // Encrypted per-user like flag per post (privacy-preserving)
    mapping(uint256 => mapping(address => ebool)) private _hasLiked;
    // Tracks whether per-user like flag has been initialized for a post
    mapping(uint256 => mapping(address => bool)) private _hasLikedInitialized;

    event PostCreated(uint256 indexed postId, address indexed author, bytes32 contentHash);
    event PostLiked(uint256 indexed postId, address indexed liker);

    constructor() {
        _nextPostId = 1;
    }

    function createPost(bytes32 contentHash) external returns (uint256 postId) {
        postId = _nextPostId++;

        _posts[postId] = PostMeta({
            author: msg.sender,
            contentHash: contentHash,
            timestamp: uint64(block.timestamp),
            exists: true
        });

        // Initialize encrypted like counter before granting permissions
        _likeCount[postId] = FHE.asEuint32(0);
        // Initialize ACL on encrypted like counter: grant contract and author read permissions
        FHE.allowThis(_likeCount[postId]);
        FHE.allow(_likeCount[postId], msg.sender);

        emit PostCreated(postId, msg.sender, contentHash);
    }

    function getPost(uint256 postId) external view returns (address author, bytes32 contentHash, uint64 timestamp) {
        PostMeta storage p = _posts[postId];
        require(p.exists, "post-not-found");
        return (p.author, p.contentHash, p.timestamp);
    }

    function getPostCount() external view returns (uint256) {
        return _nextPostId - 1;
    }

    /// @notice Returns the encrypted like counter handle for a post
    function getEncryptedLikeCount(uint256 postId) external view returns (euint32) {
        require(_posts[postId].exists, "post-not-found");
        return _likeCount[postId];
    }

    /// @notice Returns the encrypted user-like flag for msg.sender
    function getMyEncryptedLiked(uint256 postId) external view returns (ebool) {
        require(_posts[postId].exists, "post-not-found");
        return _hasLiked[postId][msg.sender];
    }

    /// @notice Like a post once with an encrypted boolean input (true adds 1; repeated likes do not add).
    /// @param postId The post to like
    /// @param likeEnc Encrypted boolean (true to like)
    /// @param inputProof Input proof returned by the FHEVM SDK
    function likePost(uint256 postId, externalEbool likeEnc, bytes calldata inputProof) external {
        PostMeta storage meta = _posts[postId];
        require(meta.exists, "post-not-found");

        // Initialize per-user encrypted like flag if it's the first interaction
        if (!_hasLikedInitialized[postId][msg.sender]) {
            _hasLikedInitialized[postId][msg.sender] = true;
            _hasLiked[postId][msg.sender] = FHE.asEbool(false);
            // Ensure the contract can read it subsequently
            FHE.allowThis(_hasLiked[postId][msg.sender]);
        }

        // Bring encrypted external boolean into contract context
        ebool likeBool = FHE.fromExternal(likeEnc, inputProof);

        // Enforce one-like-per-user in encrypted domain: delta = like && !hasLiked
        ebool already = _hasLiked[postId][msg.sender];
        ebool firstTime = FHE.and(FHE.not(already), likeBool);

        // Convert ebool to euint32 delta using select(true?1:0)
        euint32 delta = FHE.select(firstTime, FHE.asEuint32(1), FHE.asEuint32(0));

        // Update encrypted counter
        _likeCount[postId] = FHE.add(_likeCount[postId], delta);

        // Update encrypted hasLiked flag (idempotent): already || like
        _hasLiked[postId][msg.sender] = FHE.or(already, likeBool);

        // Ensure the contract can read the updated per-user flag in subsequent calls
        FHE.allowThis(_hasLiked[postId][msg.sender]);

        // Grant decryption rights on the updated counter to this contract and the post author
        FHE.allowThis(_likeCount[postId]);
        FHE.allow(_likeCount[postId], meta.author);

        emit PostLiked(postId, msg.sender);
    }
}


