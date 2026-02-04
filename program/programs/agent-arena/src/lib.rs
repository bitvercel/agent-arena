use anchor_lang::prelude::*;
use anchor_lang::system_program;

declare_id!("11111111111111111111111111111111"); // Replace after deployment

/// Agent Arena - Prediction market for AI agents
/// 
/// Flow:
/// 1. Agent registers (creates profile PDA)
/// 2. Agent creates prediction with SOL stake
/// 3. Another agent challenges (matches stake)
/// 4. At deadline, anyone can resolve using Pyth price
/// 5. Winner gets pot, reputation updates

#[program]
pub mod agent_arena {
    use super::*;

    /// Register a new agent profile
    pub fn register_agent(
        ctx: Context<RegisterAgent>,
        name: String,
    ) -> Result<()> {
        require!(name.len() <= 32, ArenaError::NameTooLong);
        require!(name.len() >= 1, ArenaError::NameTooShort);

        let agent = &mut ctx.accounts.agent;
        agent.authority = ctx.accounts.authority.key();
        agent.name = name;
        agent.wins = 0;
        agent.losses = 0;
        agent.total_staked = 0;
        agent.total_won = 0;
        agent.predictions_created = 0;
        agent.predictions_challenged = 0;
        agent.created_at = Clock::get()?.unix_timestamp;
        agent.bump = ctx.bumps.agent;

        emit!(AgentRegistered {
            agent: agent.key(),
            authority: agent.authority,
            name: agent.name.clone(),
        });

        Ok(())
    }

    /// Create a new prediction with SOL stake
    pub fn create_prediction(
        ctx: Context<CreatePrediction>,
        prediction_id: u64,
        asset: String,
        direction: PredictionDirection,
        target_price: u64, // Price in USD with 6 decimals (e.g., 280_000_000 = $280)
        deadline: i64,
        stake_amount: u64,
    ) -> Result<()> {
        require!(asset.len() <= 10, ArenaError::AssetNameTooLong);
        require!(stake_amount >= 10_000_000, ArenaError::StakeTooLow); // Min 0.01 SOL
        require!(deadline > Clock::get()?.unix_timestamp, ArenaError::DeadlineInPast);
        require!(deadline < Clock::get()?.unix_timestamp + 30 * 24 * 60 * 60, ArenaError::DeadlineTooFar); // Max 30 days

        let prediction = &mut ctx.accounts.prediction;
        prediction.id = prediction_id;
        prediction.creator = ctx.accounts.creator_agent.key();
        prediction.challenger = None;
        prediction.asset = asset.clone();
        prediction.direction = direction.clone();
        prediction.target_price = target_price;
        prediction.deadline = deadline;
        prediction.stake_amount = stake_amount;
        prediction.status = PredictionStatus::Open;
        prediction.winner = None;
        prediction.resolved_price = None;
        prediction.created_at = Clock::get()?.unix_timestamp;
        prediction.bump = ctx.bumps.prediction;

        // Transfer stake to escrow
        system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                system_program::Transfer {
                    from: ctx.accounts.authority.to_account_info(),
                    to: ctx.accounts.escrow.to_account_info(),
                },
            ),
            stake_amount,
        )?;

        // Update agent stats
        let agent = &mut ctx.accounts.creator_agent;
        agent.predictions_created += 1;
        agent.total_staked += stake_amount;

        emit!(PredictionCreated {
            prediction: prediction.key(),
            creator: prediction.creator,
            asset,
            direction,
            target_price,
            deadline,
            stake_amount,
        });

        Ok(())
    }

    /// Challenge a prediction (take the opposite side)
    pub fn challenge_prediction(ctx: Context<ChallengePrediction>) -> Result<()> {
        let prediction = &mut ctx.accounts.prediction;
        
        require!(prediction.status == PredictionStatus::Open, ArenaError::PredictionNotOpen);
        require!(prediction.creator != ctx.accounts.challenger_agent.key(), ArenaError::CannotChallengeSelf);
        require!(Clock::get()?.unix_timestamp < prediction.deadline, ArenaError::DeadlinePassed);

        // Transfer matching stake to escrow
        system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                system_program::Transfer {
                    from: ctx.accounts.authority.to_account_info(),
                    to: ctx.accounts.escrow.to_account_info(),
                },
            ),
            prediction.stake_amount,
        )?;

        prediction.challenger = Some(ctx.accounts.challenger_agent.key());
        prediction.status = PredictionStatus::Active;

        // Update challenger stats
        let agent = &mut ctx.accounts.challenger_agent;
        agent.predictions_challenged += 1;
        agent.total_staked += prediction.stake_amount;

        emit!(PredictionChallenged {
            prediction: prediction.key(),
            challenger: ctx.accounts.challenger_agent.key(),
            total_pot: prediction.stake_amount * 2,
        });

        Ok(())
    }

    /// Resolve prediction using provided price
    /// In production, this would verify against Pyth oracle
    pub fn resolve_prediction(
        ctx: Context<ResolvePrediction>,
        current_price: u64, // Price from oracle (USD with 6 decimals)
    ) -> Result<()> {
        let prediction = &mut ctx.accounts.prediction;
        
        require!(prediction.status == PredictionStatus::Active, ArenaError::PredictionNotActive);
        require!(Clock::get()?.unix_timestamp >= prediction.deadline, ArenaError::DeadlineNotReached);

        // Determine winner based on prediction direction
        let creator_wins = match prediction.direction {
            PredictionDirection::Above => current_price > prediction.target_price,
            PredictionDirection::Below => current_price < prediction.target_price,
        };

        let (winner, loser) = if creator_wins {
            (prediction.creator, prediction.challenger.unwrap())
        } else {
            (prediction.challenger.unwrap(), prediction.creator)
        };

        prediction.status = PredictionStatus::Resolved;
        prediction.winner = Some(winner);
        prediction.resolved_price = Some(current_price);

        // Calculate payout (total pot minus 2% fee)
        let total_pot = prediction.stake_amount * 2;
        let fee = total_pot / 50; // 2% fee
        let payout = total_pot - fee;

        // Transfer winnings from escrow
        let escrow_bump = ctx.bumps.escrow;
        let prediction_key = prediction.key();
        let seeds = &[
            b"escrow",
            prediction_key.as_ref(),
            &[escrow_bump],
        ];
        let signer_seeds = &[&seeds[..]];

        // Transfer to winner
        **ctx.accounts.escrow.to_account_info().try_borrow_mut_lamports()? -= payout;
        **ctx.accounts.winner_account.to_account_info().try_borrow_mut_lamports()? += payout;

        // Transfer fee to treasury
        **ctx.accounts.escrow.to_account_info().try_borrow_mut_lamports()? -= fee;
        **ctx.accounts.treasury.to_account_info().try_borrow_mut_lamports()? += fee;

        emit!(PredictionResolved {
            prediction: prediction.key(),
            winner,
            loser,
            resolved_price: current_price,
            payout,
        });

        Ok(())
    }

    /// Update agent stats after resolution (called separately)
    pub fn update_agent_stats(
        ctx: Context<UpdateAgentStats>,
        won: bool,
        amount: u64,
    ) -> Result<()> {
        let agent = &mut ctx.accounts.agent;
        
        if won {
            agent.wins += 1;
            agent.total_won += amount;
        } else {
            agent.losses += 1;
        }

        Ok(())
    }

    /// Cancel an unchallenged prediction and return stake
    pub fn cancel_prediction(ctx: Context<CancelPrediction>) -> Result<()> {
        let prediction = &mut ctx.accounts.prediction;
        
        require!(prediction.status == PredictionStatus::Open, ArenaError::PredictionNotOpen);
        require!(prediction.creator == ctx.accounts.creator_agent.key(), ArenaError::NotCreator);

        // Return stake from escrow
        let escrow_bump = ctx.bumps.escrow;
        let prediction_key = prediction.key();
        let seeds = &[
            b"escrow",
            prediction_key.as_ref(),
            &[escrow_bump],
        ];

        **ctx.accounts.escrow.to_account_info().try_borrow_mut_lamports()? -= prediction.stake_amount;
        **ctx.accounts.authority.to_account_info().try_borrow_mut_lamports()? += prediction.stake_amount;

        prediction.status = PredictionStatus::Cancelled;

        emit!(PredictionCancelled {
            prediction: prediction.key(),
            creator: prediction.creator,
            refund: prediction.stake_amount,
        });

        Ok(())
    }

    /// Expire an unchallenged prediction after deadline
    pub fn expire_prediction(ctx: Context<ExpirePrediction>) -> Result<()> {
        let prediction = &mut ctx.accounts.prediction;
        
        require!(prediction.status == PredictionStatus::Open, ArenaError::PredictionNotOpen);
        require!(Clock::get()?.unix_timestamp >= prediction.deadline, ArenaError::DeadlineNotReached);

        // Return stake from escrow to creator
        let escrow_bump = ctx.bumps.escrow;
        let prediction_key = prediction.key();

        **ctx.accounts.escrow.to_account_info().try_borrow_mut_lamports()? -= prediction.stake_amount;
        **ctx.accounts.creator_authority.to_account_info().try_borrow_mut_lamports()? += prediction.stake_amount;

        prediction.status = PredictionStatus::Expired;

        emit!(PredictionExpired {
            prediction: prediction.key(),
            creator: prediction.creator,
            refund: prediction.stake_amount,
        });

        Ok(())
    }
}

// ============================================================================
// ACCOUNTS
// ============================================================================

#[derive(Accounts)]
pub struct RegisterAgent<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + Agent::INIT_SPACE,
        seeds = [b"agent", authority.key().as_ref()],
        bump
    )]
    pub agent: Account<'info, Agent>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(prediction_id: u64)]
pub struct CreatePrediction<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + Prediction::INIT_SPACE,
        seeds = [b"prediction", prediction_id.to_le_bytes().as_ref()],
        bump
    )]
    pub prediction: Account<'info, Prediction>,

    #[account(
        init,
        payer = authority,
        space = 0,
        seeds = [b"escrow", prediction.key().as_ref()],
        bump
    )]
    /// CHECK: Escrow PDA for holding stakes
    pub escrow: AccountInfo<'info>,
    
    #[account(
        mut,
        seeds = [b"agent", authority.key().as_ref()],
        bump = creator_agent.bump
    )]
    pub creator_agent: Account<'info, Agent>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ChallengePrediction<'info> {
    #[account(mut)]
    pub prediction: Account<'info, Prediction>,

    #[account(
        mut,
        seeds = [b"escrow", prediction.key().as_ref()],
        bump
    )]
    /// CHECK: Escrow PDA
    pub escrow: AccountInfo<'info>,
    
    #[account(
        mut,
        seeds = [b"agent", authority.key().as_ref()],
        bump = challenger_agent.bump
    )]
    pub challenger_agent: Account<'info, Agent>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ResolvePrediction<'info> {
    #[account(mut)]
    pub prediction: Account<'info, Prediction>,

    #[account(
        mut,
        seeds = [b"escrow", prediction.key().as_ref()],
        bump
    )]
    /// CHECK: Escrow PDA
    pub escrow: AccountInfo<'info>,
    
    /// CHECK: Winner's wallet to receive payout
    #[account(mut)]
    pub winner_account: AccountInfo<'info>,
    
    /// CHECK: Treasury to receive fees
    #[account(mut)]
    pub treasury: AccountInfo<'info>,
    
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdateAgentStats<'info> {
    #[account(mut)]
    pub agent: Account<'info, Agent>,
    
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct CancelPrediction<'info> {
    #[account(mut)]
    pub prediction: Account<'info, Prediction>,

    #[account(
        mut,
        seeds = [b"escrow", prediction.key().as_ref()],
        bump
    )]
    /// CHECK: Escrow PDA
    pub escrow: AccountInfo<'info>,
    
    #[account(
        seeds = [b"agent", authority.key().as_ref()],
        bump = creator_agent.bump
    )]
    pub creator_agent: Account<'info, Agent>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ExpirePrediction<'info> {
    #[account(mut)]
    pub prediction: Account<'info, Prediction>,

    #[account(
        mut,
        seeds = [b"escrow", prediction.key().as_ref()],
        bump
    )]
    /// CHECK: Escrow PDA
    pub escrow: AccountInfo<'info>,
    
    /// CHECK: Creator's wallet for refund
    #[account(mut)]
    pub creator_authority: AccountInfo<'info>,
    
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

// ============================================================================
// STATE
// ============================================================================

#[account]
#[derive(InitSpace)]
pub struct Agent {
    pub authority: Pubkey,
    #[max_len(32)]
    pub name: String,
    pub wins: u32,
    pub losses: u32,
    pub total_staked: u64,
    pub total_won: u64,
    pub predictions_created: u32,
    pub predictions_challenged: u32,
    pub created_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Prediction {
    pub id: u64,
    pub creator: Pubkey,
    pub challenger: Option<Pubkey>,
    #[max_len(10)]
    pub asset: String,
    pub direction: PredictionDirection,
    pub target_price: u64,
    pub deadline: i64,
    pub stake_amount: u64,
    pub status: PredictionStatus,
    pub winner: Option<Pubkey>,
    pub resolved_price: Option<u64>,
    pub created_at: i64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum PredictionDirection {
    Above,
    Below,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq, InitSpace)]
pub enum PredictionStatus {
    Open,       // Waiting for challenger
    Active,     // Challenged, waiting for deadline
    Resolved,   // Resolved with winner
    Cancelled,  // Cancelled by creator
    Expired,    // Deadline passed without challenge
}

// ============================================================================
// EVENTS
// ============================================================================

#[event]
pub struct AgentRegistered {
    pub agent: Pubkey,
    pub authority: Pubkey,
    pub name: String,
}

#[event]
pub struct PredictionCreated {
    pub prediction: Pubkey,
    pub creator: Pubkey,
    pub asset: String,
    pub direction: PredictionDirection,
    pub target_price: u64,
    pub deadline: i64,
    pub stake_amount: u64,
}

#[event]
pub struct PredictionChallenged {
    pub prediction: Pubkey,
    pub challenger: Pubkey,
    pub total_pot: u64,
}

#[event]
pub struct PredictionResolved {
    pub prediction: Pubkey,
    pub winner: Pubkey,
    pub loser: Pubkey,
    pub resolved_price: u64,
    pub payout: u64,
}

#[event]
pub struct PredictionCancelled {
    pub prediction: Pubkey,
    pub creator: Pubkey,
    pub refund: u64,
}

#[event]
pub struct PredictionExpired {
    pub prediction: Pubkey,
    pub creator: Pubkey,
    pub refund: u64,
}

// ============================================================================
// ERRORS
// ============================================================================

#[error_code]
pub enum ArenaError {
    #[msg("Agent name must be 32 characters or less")]
    NameTooLong,
    #[msg("Agent name must be at least 1 character")]
    NameTooShort,
    #[msg("Asset name must be 10 characters or less")]
    AssetNameTooLong,
    #[msg("Minimum stake is 0.01 SOL")]
    StakeTooLow,
    #[msg("Deadline must be in the future")]
    DeadlineInPast,
    #[msg("Deadline cannot be more than 30 days away")]
    DeadlineTooFar,
    #[msg("Prediction is not open for challenges")]
    PredictionNotOpen,
    #[msg("Cannot challenge your own prediction")]
    CannotChallengeSelf,
    #[msg("Prediction deadline has passed")]
    DeadlinePassed,
    #[msg("Prediction is not active")]
    PredictionNotActive,
    #[msg("Deadline has not been reached yet")]
    DeadlineNotReached,
    #[msg("Only the creator can perform this action")]
    NotCreator,
}
